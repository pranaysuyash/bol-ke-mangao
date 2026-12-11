import { test } from "node:test";
import assert from "node:assert/strict";
import {
	initialState,
	processCommand,
	acknowledgeReadback,
	validateSaved,
} from "../public/engine.js";
const run = (s, t) => processCommand(s, t);
const ready = (s) => acknowledgeReadback(s);
test('customer metadata can be saved without catalog items, but blank and restock drafts cannot', () => {
  const customer = initialState(null, 'customer');
  assert.equal(processCommand(customer, 'draft save karo', {hasCustomerDetails:true}).save, true);
  assert.equal(processCommand(customer, 'draft save karo', {hasCustomerDetails:false}).save, undefined);
  assert.equal(processCommand(initialState(), 'draft save karo', {hasCustomerDetails:true}).save, undefined);
  const pending = {...customer, pending:{kind:'choose-pack'}};
  assert.equal(processCommand(pending, 'draft save karo', {hasCustomerDetails:true}).save, undefined);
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
  // The answer applies the change, and the draft is not saved again.
  const answered = run(asked.state, '100 gram');
  assert.equal(answered.state.pending, null);
  assert.equal(answered.state.saved, false);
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
    ['चार पैकेट चाय और तीन पैकेट बिस्कुट', 'बिस्कुट'],
    ['teen packet biscuit aur char packet chai', 'biscuit'],
    ['2 packet atta', 'atta'],
  ]) {
    const state = initialState();
    const result = run(state, input);
    assert.match(result.reply.toLowerCase(), /catalog mein nahi hai/);
    assert.ok(result.reply.toLowerCase().includes(product.toLowerCase()), result.reply);
    assert.match(result.speech, /catalog mein nahi hai/);
    assert.deepEqual(result.state, state);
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
test('explains a recognized chai and unsupported salt request without changing the draft', () => {
  const state = initialState();
  const result = run(state, 'चार पैकेट चाय और तीन पैकेट नमक।');
  assert.match(result.reply, /4 packet chai aur 3 packet namak/);
  assert.match(result.reply, /Namak catalog mein nahi hai/);
  assert.match(result.reply, /Chai ka pack size aur quantity dobara batayein/);
  assert.deepEqual(result.state, state);
  assert.equal(result.save, undefined);
  assert.equal(result.changed, false);
});
test('reports salt as unavailable without guessing an order', () => {
  const result = run(initialState(), 'teen packet namak');
  assert.match(result.reply, /Namak catalog mein nahi hai/);
  assert.deepEqual(result.state.rows, []);
});
test('explains when speech contains no recognizable order without changing the draft', () => {
  const state = initialState();
  const result = run(state, 'क्या बोलके मंगाना है, जल्दी से बता दो।');
  assert.equal(result.reply, 'Koi order samajh nahi aaya. Chai ya chini ka pack aur kitne packet batayein.');
  assert.deepEqual(result.state, state);
  assert.equal(result.changed, false);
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

test("a mixed unsized request exposes each quantity without changing the draft", () => {
	const base = initialState();
	const result = run(base, "चार पैकेट चाय और तीन पैकेट नमक।");
	assert.deepEqual(result.requestedItems, [
		{quantity: 4, product: "chai", supported: true},
		{quantity: 3, product: "namak", supported: false},
	]);
	assert.equal(result.state, base);
	assert.equal(result.save, undefined);
	const supported = run(base, "2 packet chai aur 3 packet chini");
	assert.deepEqual(supported.requestedItems.map(item => item.quantity), [2, 3]);
	assert.equal(supported.state, base);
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
