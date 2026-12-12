import { test } from "node:test";
import assert from "node:assert/strict";
import {
	initialState,
	processCommand,
	acknowledgeReadback,
	setRowQuantity,
	validateSaved,
} from "../public/engine.js";
const run = (s, t, o) => processCommand(s, t, o);
const ready = (s) => acknowledgeReadback(s);
test('customer metadata can be saved without catalog items, but blank and restock drafts cannot', () => {
  const customer = initialState(null, 'customer');
  assert.equal(processCommand(customer, 'draft save karo', {hasCustomerDetails:true}).save, true);
  assert.equal(processCommand(customer, 'draft save karo', {hasCustomerDetails:false}).save, undefined);
  assert.equal(processCommand(initialState(), 'draft save karo', {hasCustomerDetails:true}).save, undefined);
  const pending = {...customer, pending:{kind:'choose-pack'}};
  assert.equal(processCommand(pending, 'draft save karo', {hasCustomerDetails:true}).save, undefined);
});
test('devanagari save command saves like romanized (benchmark 2026-12-12: karo was unmapped)', () => {
  const seeded = ready(run(initialState(), 'chai 100 gram wale 4 packet likho').state);
  assert.equal(processCommand(seeded, 'ड्राफ्ट सेव करो').save, true);
  assert.equal(processCommand(seeded, 'ड्राफ्ट सेव करो').state.rows.length, 1);
});
test('turbo spelling variants चाई/पाकेट/पेकीट normalize like चाय/पैकेट (pool-2 benchmark 2026-12-12)', () => {
  const r = run(initialState(), 'चाई के 100 ग्राम वाले 4 पाकेट लिखो');
  assert.deepEqual(r.state.rows.map(x => [x.id, x.quantity]), [['chai-100', 4]]);
  const clar = run(initialState(), 'चाई चार पेकीट');
  assert.equal(clar.state.pending?.kind, 'choose-pack');
  assert.deepEqual(clar.state.rows, []);
});
test('devanagari relative answers and टी brand form normalize (T22 pack review round 11)', () => {
  const seeded = ready(run(initialState(), 'chai 100 gram wale 4 packet aur 500 gram wale 2 packet likho').state);
  const pending = run(seeded, 'chai teen kar do').state;
  assert.equal(pending.pending?.kind, 'choose-pack');
  const small = run(pending, 'छोटी वाली');
  assert.deepEqual(small.state.rows.map(r => [r.id, r.quantity]), [['chai-100', 3], ['chai-500', 2]]);
  const brand = run(initialState(), 'टाटा टी 100 ग्राम के 4 पैकेट लिखो');
  assert.deepEqual(brand.state.rows.map(r => [r.id, r.quantity]), [['tata-chai-100', 4]]);
});
test('save combined with another action never saves the old draft', () => {
  const state = ready(run(initialState(), 'chai 100 gram wale 4 packet likho').state);
  for (const command of ['draft save karo aur chai 100 gram ke 6 packet likho', 'draft save karo aur chini 1 kilo 2 packet likho']) {
    const result = run(state, command);
    assert.equal(result.save, undefined, command);
    assert.deepEqual(result.state, state, command);
  }
});
test('single save requests accept ordinary Hindi phrasing', () => {
  const state = ready(run(initialState(), 'chai 100 gram wale 4 packet likho').state);
  for (const command of ['draft save karo', 'ड्राफ्ट सेव कर दो']) assert.equal(run(state, command).save, true, command);
});
test('save replies describe the correct draft and say what was not sent', () => {
  const restock = ready(run(initialState(), 'chai 100 gram wale 4 packet likho').state);
  const customer = initialState(null, 'customer');
  assert.equal(run(restock, 'draft save karo').reply, 'Samaan ki list isi device par save ho gayi. Sharma ji ko order nahi bheja.');
  assert.equal(processCommand(customer, 'draft save karo', {hasCustomerDetails:true}).reply, 'Customer ka draft isi device par save ho gaya. Customer ko koi message nahi bheja.');
});
// A saved draft whose rows did not change keeps the storage word. An ambiguous
// request opens a question; that must not look like a new save, and it must not
// throw the saved state away either.
test('an ambiguous request keeps a saved draft saved and its rows untouched', () => {
  const saved = run(ready(run(initialState(), 'chai 100 gram 4 packet likho').state), 'draft save karo').state;
  assert.equal(saved.saved, true);
  const asked = run(saved, 'chai 4 packet');
  assert.equal(asked.state.pending.kind, 'choose-pack');
  assert.deepEqual(asked.state.rows, saved.rows, 'the rows on the device stay as they were');
  assert.equal(asked.state.saved, true, 'nothing on the device changed, so the badge may keep SAVED ON DEVICE');
  assert.equal(asked.changed, false);
  assert.match(asked.reply, /100 gram|500 gram/);
  // The answer repeats the stored quantity, so the draft still matches the
  // copy on the device and the badge stays SAVED ON DEVICE.
  const answered = run(asked.state, '100 gram', {deviceCopy: {rows: saved.rows}});
  assert.equal(answered.state.pending, null);
  assert.deepEqual(answered.state.rows, saved.rows);
  assert.equal(answered.state.saved, true);
});

// The badge compares the draft with the copy saved on the device. An answer
// with the stored quantity is not a change; another quantity is.
test('the badge compares the draft with the saved copy', () => {
  const saved = run(ready(run(initialState(), 'chai 100 gram 4 packet likho').state), 'draft save karo').state;
  assert.equal('savedRows' in saved, false, 'the device copy is not draft state');
  const copy = saved.rows;
  const copyOf = {rows: copy};
  const same = run(run(saved, 'chai 4 packet').state, '100 gram', {deviceCopy: copyOf});
  assert.equal(same.state.pending, null);
  assert.equal(same.state.saved, true, 'the same quantity does not need a save');
  assert.equal(same.state.needsReadback, false, 'nothing changed, so there is nothing new to hear');
  assert.equal(same.changed, false);
  const repeated = run(saved, 'chai 100 gram 4 packet', {deviceCopy: copyOf});
  assert.equal(repeated.state.saved, true, 'restating the stored line needs no save');
  assert.equal(repeated.state.needsReadback, false, 'and no readback');
  const other = run(run(saved, 'chai 6 packet').state, '100 gram', {deviceCopy: copyOf});
  assert.deepEqual(other.state.rows.map((row) => row.quantity), [6]);
  assert.equal(other.state.saved, false, 'a new quantity needs a save');
  assert.equal(other.state.needsReadback, true, 'a change is heard before it can be saved');
  // The screen follows the same rule as the voice.
  const edited = setRowQuantity(saved, saved.rows[0].id, 7, copyOf);
  assert.equal(edited.saved, false, 'a screen edit needs a save');
  const restored = setRowQuantity(edited, saved.rows[0].id, 4, copyOf);
  assert.equal(restored.saved, true, 'the stored quantity needs no new save');
  assert.equal(setRowQuantity(edited, saved.rows[0].id, 4).saved, false, 'no copy means NOT SAVED');
  // The rule for a turn that changes nothing: the turn does not ask for a
  // readback, so Save stays open and writes the same rows again.
  assert.equal(run(same.state, 'draft save karo').save, true, 'Save is not blocked after a no-change turn');
});

test('a no-change turn keeps a readback that is already open', () => {
  // The first turn changed the draft, so it still needs its readback. Repeating
  // the same line does not cancel that confirmation.
  const changed = run(initialState(), 'chai 100 gram 4 packet likho').state;
  assert.equal(changed.needsReadback, true);
  const repeated = run(changed, 'chai 100 gram 4 packet likho');
  assert.equal(repeated.state.needsReadback, true, 'the earlier change is still unconfirmed');
  assert.equal(run(repeated.state, 'draft save karo').save, undefined, 'and Save is still blocked');
});

// A saved draft that really changes must lose the storage word.
test('a clear change to a saved draft asks for a new save', () => {
  const saved = run(ready(run(initialState(), 'chai 100 gram 4 packet likho').state), 'draft save karo').state;
  const changed = run(saved, 'chai 100 gram 6 packet');
  assert.equal(changed.state.pending, null);
  assert.equal(changed.state.saved, false);
  assert.notDeepEqual(changed.state.rows, saved.rows);
});

test('recognizes a packet count directly after the pack unit', () => {
  const result = run(initialState(), 'chai 100 gram 5 packet likho');
  assert.deepEqual(result.state.rows.map(row => [row.pack, row.quantity]), [[100, 5]]);
  assert.equal(result.state.pending, null);
});
test('handles unfamiliar items structurally without a product-specific exception', () => {
  for (const [input, product] of [
    ['चार पैकेट चाय और तीन पैकेट जीरा', 'जीरा'],
    ['teen packet jeera aur char packet chai', 'jeera'],
    ['2 packet besan', 'besan'],
  ]) {
    const state = initialState();
    const result = run(state, input);
    assert.match(result.reply.toLowerCase(), /catalog mein nahi hai/);
    assert.ok(result.reply.toLowerCase().includes(product.toLowerCase()), result.reply);
    assert.match(result.speech, /catalog mein nahi hai/);
    // T30: a wholly-unsupported single product now ends in an add offer
    // (pending set); mixed clauses keep the old retry prompt, pending null.
    assert.deepEqual(result.state.rows, state.rows);
    if (product === 'besan') assert.equal(result.state.pending?.kind, 'catalog-add');
    else assert.equal(result.state.pending, null);
  }
});
test('unexpected items cannot resolve a pending pack or quantity', () => {
  let initial = run(initialState(), 'chai sau gram wale chaar packet aur panch sau gram wale do packet likho').state;
  initial = run(ready(initial), 'chai teen kar do').state;
  const choice = run(initial, 'sau gram biscuit');
  assert.deepEqual(choice.state, initial);
  assert.deepEqual(run(initial, 'sau gram aur 4 packet').state, initial);
  assert.deepEqual(run(initial, 'sau gram 4 packet').state, initial);
  let missing = run(initialState(), 'chai 100 gram wale likho').state;
  const quantity = run(missing, '3 packet biscuit');
  assert.deepEqual(quantity.state, missing);
});
test('explains a recognized chai and unsupported jeera request without changing the draft', () => {
  const state = initialState();
  const result = run(state, 'चार पैकेट चाय और तीन पैकेट जीरा।');
  assert.match(result.reply, /4 packet chai aur 3 packet जीरा/);
  assert.match(result.reply, /जीरा catalog mein nahi hai/);
  assert.match(result.reply, /Chai ka pack size aur quantity dobara batayein/);
  assert.deepEqual(result.state, state);
  assert.equal(result.save, undefined);
  assert.equal(result.changed, false);
});
test('reports jeera as unavailable without guessing an order', () => {
  const result = run(initialState(), 'teen packet jeera');
  assert.match(result.reply, /Jeera catalog mein nahi hai/);
  assert.deepEqual(result.state.rows, []);
});
test('explains when speech contains no recognizable order without changing the draft', () => {
  const state = initialState();
  const result = run(state, 'क्या बोलके मंगाना है, जल्दी से बता दो।');
  assert.equal(result.reply, 'Koi order samajh nahi aaya. Chai ya chini ya namak ya atta ya dal ya tel ya tata chai ya lipton chai ya biscuit ya tata namak ya aashirvaad atta ya tata dal ya fortune tel ya parle biscuit ya britannia biscuit ka pack aur kitne packet batayein. Screen par list check karein. Koi badlav nahi hua.');
  assert.deepEqual(result.state, state);
  assert.equal(result.changed, false);
});
test('finding 156: every reject ends in an active, true ask — no dead ends', () => {
  // remove-by-reference lands in the no-item class: the ask names the screen
  // path that exists today (Remove, 73) and keeps the no-change guarantee.
  const remove = run(initialState(), 'pehle wala hata do');
  assert.equal(remove.reply, 'Koi order samajh nahi aaya. Chai ya chini ya namak ya atta ya dal ya tel ya tata chai ya lipton chai ya biscuit ya tata namak ya aashirvaad atta ya tata dal ya fortune tel ya parle biscuit ya britannia biscuit ka pack aur kitne packet batayein. Screen par list check karein. Koi badlav nahi hua.');
  assert.equal(remove.changed, false);
  // Negation correction is anchored now (product-gaps batch): with no
  // matching draft row it rejects honestly and still ends in an active ask.
  const negation = run(initialState(), 'chai teen nahi chhe kar do');
  assert.equal(negation.reply, 'Saaf nahi samajh aaya. Dobara batayein. Koi badlav nahi hua.');
  assert.equal(negation.changed, false);
  // a multi-product packet request now queues pack clarification (T26 1b):
  // nothing applies, and the reply ends in the active pack question.
  const multi = run(initialState(), 'do packet chai aur teen packet chini likho');
  assert.equal(multi.changed, false);
  assert.deepEqual(multi.state.rows, []);
  assert.equal(multi.state.pending?.kind, 'choose-pack-multi');
  assert.match(multi.reply, /Pehle chai batayein/);
  // the save-intent refusal says what to say instead of only refusing.
  const saveStray = run(initialState(), 'draft save kardo');
  assert.equal(saveStray.reply, 'Saaf nahi samajh aaya. Draft save karo kahiye. Koi badlav nahi hua.');
  assert.equal(saveStray.changed, false);
  // the out-of-catalog class keeps its verdict for now: its active ask
  // ("Add kar dun?") may only ship with the flow that answers it (T30+T32).
  const salt = run(initialState(), 'teen packet jeera');
  assert.match(salt.reply, /Jeera catalog mein nahi hai/);
  assert.match(salt.reply, /Koi badlav nahi hua/);
  assert.equal(salt.changed, false);
});
test('finding 127: a verbatim restatement of the stored line is not a change', () => {
  let state = initialState();
  state = run(state, 'chai 100 gram ke 4 packet likho').state;
  const stateAfterAdd = run(state, 'chai 100 gram 4 packet likho');
  assert.equal(stateAfterAdd.changed, false,
    'the computed changed flag must not be shadowed by a literal true');
  assert.equal(stateAfterAdd.state.saved, state.saved);
  assert.equal(stateAfterAdd.state.needsReadback, state.needsReadback);
});
test('finding 128: a relative pack answer refuses an extra spoken quantity', () => {
  let state = initialState();
  state = run(state, 'chai 100 gram 2 packet likho').state;
  state = run(state, 'chai 500 gram 3 packet likho').state;
  const pending = run(state, 'chai teen kar do');
  assert.equal(pending.state.pending?.kind, 'choose-pack');
  const mixed = run(pending.state, 'chhoti wali 2 packet');
  assert.equal(mixed.changed, false, 'the spoken 2 packet must not be silently dropped');
  assert.deepEqual(mixed.state.rows, state.rows);
  assert.match(mixed.reply, /100 gram wale ya 500 gram wale/);
});
test('finding 159: an answer about a different item is acknowledged, not absorbed', () => {
  let state = initialState();
  state = run(state, 'chai 100 gram 2 packet likho').state;
  state = run(state, 'chai 500 gram 3 packet likho').state;
  const pending = run(state, 'chai teen kar do');
  const foreign = run(pending.state, 'chini 100 gram 2 packet');
  assert.equal(foreign.changed, false);
  assert.match(foreign.reply, /Pehle chai batayein/);
  assert.match(foreign.reply, /Phir chini batayein/);
  assert.equal(foreign.state.pending?.kind, 'choose-pack', 'the pending survives');
  const foreignQ = run(pending.state, 'chini ke do packet');
  assert.match(foreignQ.reply, /kitne packet\? Pehle chai batayein|Pehle chai batayein/);
});
test('finding 161: polite save phrasing passes the save gate', () => {
  const state = initialState();
  const result = run(state, 'kripya draft save karo');
  assert.equal(result.reply, 'Draft khaali hai. Pehle samaan batayein.',
    'kripya must reach the draft-state checks, not the mixed-save refusal');
});
test('finding 166: brand tokens strip before a recognized item — the order parses', () => {
  const branded = run(initialState(), 'tata tea 100 gram ke 4 packet likho');
  assert.equal(branded.changed, true, 'a brand modifier must not kill a good order');
  assert.deepEqual(branded.state.rows, [{ id: 'tata-chai-100', name: 'tata chai', pack: 100, unit: 'g', quantity: 4 }]);
  const devanagari = run(initialState(), 'टाटा चाय 100 ग्राम के 4 पैकेट लिखो');
  assert.equal(devanagari.changed, true, 'the Devanagari brand form the ASR path emits must parse');
  assert.deepEqual(devanagari.state.rows, [{ id: 'tata-chai-100', name: 'tata chai', pack: 100, unit: 'g', quantity: 4 }]);
  const lipton = run(initialState(), 'lipton tea do packet');
  assert.equal(lipton.changed, false);
  assert.match(lipton.reply, /100 gram wale ya 250 gram wale ya 500 gram wale/);
});
test('finding 166: brand safety — no wrong mutation, unknown brand alone stays honest', () => {
  // Brand tokens strip per clause, but a branded multi-clause sentence
  // still rejects atomically at the clause gate — no partial application,
  // no chai substitution (namak is cataloged since the OD-A seed batch).
  const mixed = run(initialState(), 'tata tea 100 gram ke 4 packet aur tata salt 500 gram ke 2 packet likho');
  assert.equal(mixed.changed, false);
  assert.deepEqual(mixed.state.rows, []);
  assert.match(mixed.reply, /Ek samaan aur uske pack/);
  // A brand alone is not an order.
  const alone = run(initialState(), 'tata');
  assert.equal(alone.changed, false);
  assert.deepEqual(alone.state.rows, []);
  // Brand-after strips as a modifier now (product-gaps batch); without a
  // pack size the turn takes the normal pack-size question, still no mutation.
  const after = run(initialState(), 'chai tata wali 4 packet likho');
  assert.equal(after.changed, false);
  assert.deepEqual(after.state.rows, []);
  assert.match(after.reply, /Kaun sa pack size/);
  // Brand + recognized product (salt alias -> namak): the seeded tata
  // namak line records the brand; never substitutes chai.
  const salt = run(initialState(), 'tata salt ek kilo ke 2 packet');
  assert.equal(salt.changed, true);
  assert.deepEqual(salt.state.rows.map((r) => [r.id, r.quantity]), [['tata-namak-1000', 2]]);
  // Brand + count-first form flows into the normal pack-size question.
  const countFirst = run(initialState(), 'tata chai do packet');
  assert.equal(countFirst.changed, false);
  assert.match(countFirst.reply, /100 gram wale ya 250 gram wale ya 500 gram wale/);
  assert.equal(countFirst.state.pending?.kind, 'choose-pack');
});
test('accepts common Hindi phrasing and quantity before a single pack', () => {
  for (const text of [
    'मुझे 100 ग्राम चाय के चार पैकेट चाहिए',
    'चाय के 100 ग्राम वाले चार पैकेट लिख दीजिए',
    'हाँ चाय के 100 ग्राम वाले चार पैकेट लिखो',
    'चार पैकेट 100 ग्राम चाय लिखो',
  ]) {
    const result = run(initialState(), text);
    assert.deepEqual(result.state.rows.map(({pack, quantity}) => [pack, quantity]), [[100, 4]], text);
  }
  const ambiguous = run(initialState(), 'चार पैकेट 100 ग्राम और 500 ग्राम चाय लिखो');
  assert.deepEqual(ambiguous.state.rows, []);
});
test("Round 1 four-turn flow, ambiguity and idempotent save", () => {
	let s = initialState();
	let a = run(
		s,
		"Sharma ji ke order mein chai ke sau gram wale chaar packet aur five hundred gram wale do packet likho",
	);
	assert.deepEqual(
		a.state.rows.map((r) => [r.pack, r.quantity]),
		[
			[100, 4],
			[500, 2],
		],
	);
	s = ready(a.state);
	a = run(s, "chai teen kar do");
	assert.deepEqual(a.state.rows, s.rows);
	assert.equal(a.state.pending.kind, "choose-pack");
	s = a.state;
	a = run(s, "draft save karo");
	assert.deepEqual(a.state.rows, s.rows);
	assert.equal(a.save, undefined);
	s = a.state;
	a = run(s, "sau gram wale");
	assert.deepEqual(
		a.state.rows.map((r) => [r.pack, r.quantity]),
		[
			[100, 3],
			[500, 2],
		],
	);
	s = a.state;
	assert.equal(run(s, "draft save karo").save, undefined);
	s = ready(s);
	a = run(s, "draft save karo");
	assert.equal(a.save, true);
	assert.equal(a.state.id, "sharma-draft");
	assert.equal(run(a.state, "draft save karo").state.id, "sharma-draft");
	assert.match(a.reply, /order nahi bheja/);
});
test("missing quantity is atomic, cancellation leaves draft unchanged", () => {
	let s = initialState();
	let a = run(s, "chai 100 gram wale 4 packet aur 500 gram wale likho");
	assert.equal(a.state.rows.length, 0);
	assert.equal(a.state.pending.kind, "missing-quantity");
	let b = run(a.state, "cancel");
	assert.equal(b.state.rows.length, 0);
	a = run(s, "chai 100 gram wale 4 packet aur 500 gram wale likho");
	b = run(a.state, "do packet");
	assert.deepEqual(
		b.state.rows.map((r) => r.quantity),
		[4, 2],
	);
});
test("Devanagari, mixed numbers and unfamiliar items", () => {
	let a = run(
		initialState(),
		"शर्मा जी के ऑर्डर में चाय के १०० ग्राम वाले चार पैकेट लिखो",
	);
	assert.equal(a.state.rows[0]?.quantity, 4);
	let b = run(initialState(), "biscuit chai 100 gram wale 4 packet likho");
	assert.equal(b.state.rows.length, 0);
	assert.equal(b.changed, false);
});
test("invalid, background acknowledgments and invalid saved state do not create orders", () => {
	for (const s of [
		"",
		"haan",
		"theek hai",
		"chai 200 gram 4 packet",
		"random",
	]) {
		let a = run(initialState(), s);
		assert.deepEqual(a.state.rows, []);
		assert.equal(a.save, undefined);
	}
	assert.equal(
		validateSaved({
			id: "sharma-draft",
			rows: [
				{ id: "chai-100", name: "chai", pack: 100, unit: "g", quantity: 0 },
			],
		}),
		null,
	);
});
test("dictation spellings for pack sizes and ambiguous follow-ups stay safe", () => {
	let a = run(
		initialState(),
		"chai saugram wale char packet aur panch saugram wale do packet likho",
	);
	assert.deepEqual(
		a.state.rows.map((r) => [r.pack, r.quantity]),
		[
			[100, 4],
			[500, 2],
		],
	);
	let b = run(ready(a.state), "chai teen kar do");
	let c = run(b.state, "haan");
	assert.deepEqual(c.state.rows, b.state.rows);
	assert.ok(c.state.pending);
	const answer = run(c.state, "सौ gram वाला");
	assert.equal(answer.state.pending, null);
	assert.deepEqual(answer.state.rows.map(({pack, quantity}) => [pack, quantity]), [[100, 3], [500, 2]]);
});
test("an incomplete joining phrase cannot partially change a draft", () => {
	const a = run(initialState(), "chai 100 gram wale 4 packet aur");
	assert.deepEqual(a.state.rows, []);
});

test("recognizes the observed local Whisper spelling of a Hindi order", () => {
	const result = run(
		initialState(),
		"Sharma ji ke order mein chaay ke 100 gram wale chaar paket likho",
	);
	assert.deepEqual(
		result.state.rows.map(({ pack, quantity }) => [pack, quantity]),
		[[100, 4]],
	);
});

test("accepts the local model two-pack transcript without changing quantities", () => {
	const result = run(
		initialState(),
		"Sharma ji ki order me chai ki 100 gram wale 4 paket And 500 gram wale 2 paket liko",
	);
	assert.deepEqual(
		result.state.rows.map(({ pack, quantity }) => [pack, quantity]),
		[
			[100, 4],
			[500, 2],
		],
	);
});

test("customer orders use the same ambiguity and no-send rules without supplier wording", () => {
  let result = run(initialState(null, "customer"), "chai sau gram wale chaar packet aur panch sau gram wale do packet likho");
  assert.equal(result.state.id, "customer-draft");
  assert.match(result.reply, /Customer draft/);
  assert.doesNotMatch(result.reply, /Sharma/);
  const before = ready(result.state);
  result = run(before, "chai teen kar do");
  assert.deepEqual(result.state.rows, before.rows);
  assert.equal(result.state.pending.kind, "choose-pack");
  assert.equal(run(result.state, "draft save karo").save, undefined);
  result = run(result.state, "sau gram wale");
  assert.deepEqual(result.state.rows.map(r => [r.pack, r.quantity]), [[100, 3], [500, 2]]);
  result = run(ready(result.state), "draft save karo");
  assert.equal(result.save, true);
  assert.match(result.reply, /Customer ko koi message nahi bheja/);
  assert.doesNotMatch(result.reply, /Sharma/);
  assert.ok(validateSaved({id: result.state.id, rows: result.state.rows}, "customer-draft"));
  assert.equal(validateSaved({id: result.state.id, rows: result.state.rows}), null);
});


test("a packet request keeps its count until the requested pack is confirmed", () => {
	for (const input of ["4 packet chai", "chai ke chaar packet likho"]) {
		const base = run(initialState(), "chini 1 kilo 2 packet likho").state;
		const {state} = run(base, input);
		assert.equal(state.pending.quantity, 4);
		assert.deepEqual(state.rows, base.rows);
		for (const answer of ["1 kg", "500 g chini chai", "500 gram 6 packet", "draft save karo"])
			assert.deepEqual(run(state, answer).state, state);
		assert.deepEqual(run(state, "cancel").state, base);
		const selected = run(state, "पाँच सौ ग्राम बाले।").state;
		assert.deepEqual(selected.rows.map(r => [r.id, r.quantity]), [["chini-1000", 2], ["chai-500", 4]]);
		assert.equal(selected.pending, null);
		assert.equal(selected.needsReadback, true);
	}
});

test("a mixed unsized request queues clarification; unsupported still exposes quantities untouched", () => {
	const base = initialState();
	const result = run(base, "चार पैकेट चाय और तीन पैकेट जीरा।");
	assert.deepEqual(result.requestedItems, [
		{quantity: 4, product: "chai", supported: true},
		{quantity: 3, product: "जीरा", supported: false},
	]);
	assert.equal(result.state, base);
	assert.equal(result.save, undefined);
	const supported = run(base, "2 packet chai aur 3 packet chini");
	assert.deepEqual(supported.requestedItems.map(item => item.quantity), [2, 3]);
	assert.deepEqual(supported.state.rows, [], "rows change only when the queue drains");
	assert.equal(supported.state.pending?.kind, "choose-pack-multi");
});

test('local synthetic speech variants resolve only the selected chai pack', () => {
  const order = run(initialState(), 'Chai ke 100 gram wali, 4 paket, 500 gram wali 2 paket likho.').state;
  const pending = run(ready(order), 'chai tín kar do').state;
  assert.equal(pending.pending?.kind, 'choose-pack');
  assert.deepEqual(pending.rows, order.rows);
  const resolved = run(pending, '100 gm vali').state;
  assert.equal(resolved.pending, null);
  assert.deepEqual(resolved.rows.map(({pack, quantity}) => [pack, quantity]), [[100, 3], [500, 2]]);
});

test('bare save phrases save without the word draft (hands-free probe 2026-12-12)', () => {
  const seeded = ready(run(initialState(), 'chai 100 gram wale 4 packet likho').state);
  for (const phrase of ['save karo', 'save', 'save kar do', 'save please']) {
    assert.equal(processCommand(seeded, phrase).save, true, phrase);
  }
  // Mixed bare save+item still never saves in the same turn.
  assert.equal(processCommand(seeded, 'save karo aur chai 100 gram ke 6 packet likho').save, undefined);
});

test('relative pack answers resolve a clarification (chhoti/badi wali)', () => {
  const base = ready(run(initialState(), 'chai 100 gram wale 4 packet aur 500 gram wale 2 packet likho').state);
  const pending = run(base, 'chai teen kar do').state;
  assert.ok(pending.pending, 'expected a choose-pack pending');
  const small = processCommand(pending, 'chhoti wali').state;
  assert.equal(small.rows.find(r => r.id === 'chai-100').quantity, 3);
  assert.equal(small.rows.find(r => r.id === 'chai-500').quantity, 2);
  const pending2 = run(base, 'chai teen kar do').state;
  const big = processCommand(pending2, 'badi wali').state;
  assert.equal(big.rows.find(r => r.id === 'chai-500').quantity, 3);
  assert.equal(big.rows.find(r => r.id === 'chai-100').quantity, 4);
});

test('read-draft phrases speak the draft without changing it (hands-free round 2)', () => {
  const seeded = ready(run(initialState(), 'chai 100 gram wale 4 packet likho').state);
  for (const phrase of ['list sunao', 'draft sunao', 'kya hai isme', 'order dikhao']) {
    const r = processCommand(seeded, phrase);
    assert.match(r.reply, /100 gram chai ke 4 packet/, phrase);
    assert.equal(r.save, undefined, phrase);
    assert.deepEqual(r.state.rows, seeded.rows, phrase);
  }
  assert.match(processCommand(initialState(), 'list sunao').reply, /khaali/);
});

test('spoken openers do not reject a good order (bhaiya / suno fillers)', () => {
  const r = processCommand(initialState(), 'bhaiya suno chai 100 gram ke 4 packet likho');
  assert.deepEqual(r.state.rows.map(x => [x.id, x.quantity]), [['chai-100', 4]]);
});

test('theek hai save karo saves (confirmation words before save)', () => {
  const seeded = ready(run(initialState(), 'chai 100 gram wale 4 packet likho').state);
  assert.equal(processCommand(seeded, 'theek hai save karo').save, true);
});

test('explicit multi-product clauses apply atomically in one turn (R1)', () => {
  const r = processCommand(initialState(), 'chai 100 gram ke 4 packet aur chini 1 kilo ke 2 packet likho');
  assert.deepEqual(r.state.rows.map(x => [x.id, x.quantity]), [['chai-100', 4], ['chini-1000', 2]]);
  assert.equal(r.changed, true);
});

test('multi-product falsifiers: unsupported or duplicate clause changes nothing', () => {
  const seeded = ready(run(initialState(), 'chai 100 gram wale 4 packet likho').state);
  const unsupported = processCommand(seeded, 'chai 100 gram ke 4 packet aur jeera 1 kilo ke 2 packet likho');
  assert.equal(unsupported.changed, false);
  assert.deepEqual(unsupported.state.rows.map(x => [x.id, x.quantity]), [['chai-100', 4]]);
  const dup = processCommand(seeded, 'chai 100 gram ke 4 packet aur chai 100 gram ke 6 packet likho');
  assert.equal(dup.changed, false);
  assert.deepEqual(dup.state.rows.map(x => [x.id, x.quantity]), [['chai-100', 4]]);
});

test('same-item two-pack utterance still works after multi-product support', () => {
  const r = processCommand(initialState(), 'chai 100 gram 4 aur 500 gram 2 packet likho');
  assert.deepEqual(r.state.rows.map(x => [x.id, x.quantity]), [['chai-100', 4], ['chai-500', 2]]);
});

test('aadha kilo is a 500g pack qualifier, never a quantity (R4)', () => {
  const chai = processCommand(initialState(), 'chai aadha kilo ke 2 packet likho');
  assert.deepEqual(chai.state.rows.map(x => [x.id, x.quantity]), [['chai-500', 2]]);
  const chini = processCommand(initialState(), 'chini aadha kilo wala 1 packet likho');
  assert.equal(chini.changed, false, 'no 500g chini pack exists, so nothing applies');
  assert.deepEqual(chini.state.rows, []);
  const qtyPosition = processCommand(initialState(), 'chini aadha packet likho');
  // Product-gaps batch: bare half of the only pack size = loose 500 gram.
  assert.deepEqual(qtyPosition.state.rows.map((r) => [r.id, r.quantity]), [['chini-loose', 1]]);
});

test('multi catalog-validation branch: one valid + one nonexistent pack changes nothing', () => {
  const r = processCommand(initialState(), 'chai 500 gram 4 packet aur chini 500 gram 2 packet likho');
  assert.equal(r.changed, false);
  assert.deepEqual(r.state.rows, [], 'chini has no 500g pack, so the whole turn must reject');
});

test('a stray trailing kilo never flips a 500 pack to 1000', () => {
  const r = processCommand(initialState(), 'chai 500 kilo ke 2 packet likho');
  assert.deepEqual(r.state.rows.map(x => [x.id, x.quantity]), [['chai-500', 2]]);
});

test('a complete foreign order during a pending is queued and applies after the answer (finding 159 queue half)', () => {
  let state = run(initialState(), 'chai 100 gram 4 packet likho').state;
  state = run(state, 'chai 500 gram 2 packet likho').state;
  const pending = run(state, 'chai teen kar do');
  assert.equal(pending.state.pending?.kind, 'choose-pack');
  const queued = run(pending.state, 'chini 1 kilo 2 packet');
  assert.equal(queued.changed, false, 'nothing applies while the pack question is live');
  assert.equal(queued.state.pending?.kind, 'choose-pack');
  assert.equal(queued.state.pending?.queued, 'chini 1 kilo 2 packet');
  const resolved = run(queued.state, 'sau gram');
  assert.deepEqual(resolved.state.rows.map(r => [r.id, r.quantity]), [['chai-100', 3], ['chai-500', 2], ['chini-1000', 2]]);
  assert.equal(resolved.state.pending, null);
});

test('cancel discards a queued foreign order with the pending', () => {
  let state = run(initialState(), 'chai 100 gram 4 packet likho').state;
  state = run(state, 'chai 500 gram 2 packet likho').state;
  const pending = run(state, 'chai teen kar do').state;
  const queued = run(pending, 'chini 1 kilo 2 packet').state;
  const cancelled = run(queued, 'cancel');
  assert.equal(cancelled.state.pending, null);
  assert.deepEqual(cancelled.state.rows.map(r => [r.id, r.quantity]), [['chai-100', 4], ['chai-500', 2]]);
});
