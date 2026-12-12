import { test } from "node:test";
import assert from "node:assert/strict";
import { addCatalogItem, catalog, catalogItems } from "../public/catalog.js";
import { initialState, processCommand } from "../public/engine.js";

// Product-gap batch (owner directive 12 Dec 2026, all items except the
// GitHub-related one): anchored negation corrections, relative adds,
// draft-local voice remove, fraction words, brand variants, pending
// queue robustness (foreign multi + queued-slot append), compound
// loose weights, 2dp litres, basket-archetype seeds.

const fresh = () => initialState(null);
const seeded = (text) => processCommand(fresh(), text).state;
const rowsOf = (r) => r.state.rows.map((x) => [x.id, x.quantity]);
function cleanup(name) {
	catalogItems.splice(catalogItems.findIndex((i) => i.name === name), 1);
	for (let i = catalog.length - 1; i >= 0; i--) if (catalog[i].name === name) catalog.splice(i, 1);
}

// --- negation corrections (anchored: old qty must match the row) ---
test("negation: 'chai chaar nahi chhe kar do' sets the matching row to 6", () => {
	const s = seeded("chai 100 gram wale 4 packet likho");
	const r = processCommand(s, "chai chaar nahi chhe kar do");
	assert.deepEqual(rowsOf(r), [["chai-100", 6]]);
	assert.equal(r.changed, true);
});

test("negation with pack specified targets that pack only", () => {
	const s = seeded("chai 100 gram wale 4 packet aur 500 gram wale 2 packet likho");
	const r = processCommand(s, "chai 100 gram wale chaar nahi chhe kar do");
	assert.deepEqual(rowsOf(r), [["chai-100", 6], ["chai-500", 2]]);
});

test("negation with mismatched old quantity rejects without mutation", () => {
	const s = seeded("chai 100 gram wale 4 packet likho");
	const r = processCommand(s, "chai teen nahi chhe kar do");
	assert.equal(r.changed, false);
	assert.deepEqual(rowsOf(r), [["chai-100", 4]]);
});

test("negation matching two rows asks pack size with the new quantity held", () => {
	const s = seeded("chai 100 gram wale 4 packet aur 500 gram wale 4 packet likho");
	const r = processCommand(s, "chai chaar nahi chhe kar do");
	assert.deepEqual(rowsOf(r), [["chai-100", 4], ["chai-500", 4]]);
	assert.equal(r.state.pending?.kind, "choose-pack");
	assert.equal(r.state.pending?.quantity, 6);
	const done = processCommand(r.state, "500 gram");
	assert.deepEqual(rowsOf(done), [["chai-100", 4], ["chai-500", 6]]);
});

test("negation works in Devanagari", () => {
	const s = seeded("chai 100 gram wale 4 packet likho");
	const r = processCommand(s, "चाय चार नहीं छह कर दो");
	assert.deepEqual(rowsOf(r), [["chai-100", 6]]);
});

// --- relative adds ---
test("relative add on a single-row draft adds to that row", () => {
	const s = seeded("chai 100 gram wale 4 packet likho");
	const r = processCommand(s, "das packet aur jod do");
	assert.deepEqual(rowsOf(r), [["chai-100", 14]]);
});

test("relative add with item named adds to its only row", () => {
	const s = seeded("chini 1 kilo ke 3 packet likho");
	const r = processCommand(s, "chini 2 packet aur jod do");
	assert.deepEqual(rowsOf(r), [["chini-1000", 5]]);
});

test("relative add with pack specified adds to that row", () => {
	const s = seeded("chai 100 gram wale 4 packet aur 500 gram wale 2 packet likho");
	const r = processCommand(s, "chai 500 gram wale 2 packet aur jod do");
	assert.deepEqual(rowsOf(r), [["chai-100", 4], ["chai-500", 4]]);
});

test("relative add without item on a multi-row draft changes nothing", () => {
	const s = seeded("chai 100 gram wale 4 packet aur 500 gram wale 2 packet likho");
	const r = processCommand(s, "das packet aur jod do");
	assert.equal(r.changed, false);
	assert.deepEqual(rowsOf(r), [["chai-100", 4], ["chai-500", 2]]);
});

// --- voice remove (draft-local only; saved-data deletion stays button-only, OD-J) ---
test("voice remove by item removes its draft rows and nothing else", () => {
	const s = seeded("chai 100 gram wale 4 packet aur chini 1 kilo ke 2 packet likho");
	const r = processCommand(s, "chini hata do");
	assert.deepEqual(rowsOf(r), [["chai-100", 4]]);
	assert.equal(r.changed, true);
	assert.equal(r.state.pending, null);
});

test("voice remove 'pehle wala hata do' removes the first row", () => {
	const s = seeded("chai 100 gram wale 4 packet aur chini 1 kilo ke 2 packet likho");
	const r = processCommand(s, "pehle wala hata do");
	assert.deepEqual(rowsOf(r), [["chini-1000", 2]]);
});

test("voice remove with pack specified removes only that row", () => {
	const s = seeded("chai 100 gram wale 4 packet aur 500 gram wale 2 packet likho");
	const r = processCommand(s, "chai 500 gram wala hata do");
	assert.deepEqual(rowsOf(r), [["chai-100", 4]]);
});

test("voice remove of an absent item changes nothing", () => {
	const s = seeded("chai 100 gram wale 4 packet likho");
	const r = processCommand(s, "jeera hata do");
	assert.equal(r.changed, false);
	assert.deepEqual(rowsOf(r), [["chai-100", 4]]);
});

// --- fractions ---
test("aadha kilo orders loose 500 gram; dedh kilo orders loose 1500 gram", () => {
	assert.deepEqual(rowsOf(processCommand(fresh(), "chini aadha kilo")), [["chini-loose", 1]]);
	assert.deepEqual(rowsOf(processCommand(fresh(), "chini dedh kilo")), [["chini-loose", 3]]);
});

test("aadha packet asks for a whole-packet count and changes nothing", () => {
	const r = processCommand(fresh(), "chai aadha packet likho");
	assert.equal(r.changed, false);
	assert.deepEqual(r.state.rows, []);
	assert.match(r.reply, /Kitne packet/);
});

// --- brand variants ---
test("possessive brand 'tata ki chai' records the tata chai line", () => {
	const r = processCommand(fresh(), "tata ki chai 100 gram ke 4 packet likho");
	assert.deepEqual(rowsOf(r), [["tata-chai-100", 4]]);
	assert.match(r.reply, /tata chai/);
});

test("count-first brand form 'tata chai do packet' asks tata chai packs", () => {
	const r = processCommand(fresh(), "tata chai do packet");
	assert.equal(r.state.pending?.kind, "choose-pack");
	assert.deepEqual(r.state.pending?.choices.map((c) => c.id), ["tata-chai-100", "tata-chai-250", "tata-chai-500"]);
});

test("brand after item 'chai tata wali' records the tata chai line", () => {
	const r = processCommand(fresh(), "chai tata wali 100 gram ke 4 packet likho");
	assert.deepEqual(rowsOf(r), [["tata-chai-100", 4]]);
	const r2 = processCommand(fresh(), "chai tata 100 gram ke 4 packet likho");
	assert.deepEqual(rowsOf(r2), [["tata-chai-100", 4]]);
});

// --- pending robustness: foreign multi queued; second foreign appends ---
test("a foreign unsized multi during the queue is held and runs after the drain", () => {
	let s = processCommand(fresh(), "do packet chini aur chai teen packet").state;
	assert.equal(s.pending?.kind, "choose-pack-multi");
	const held = processCommand(s, "namak 2 packet aur dal 3 packet");
	assert.equal(held.changed, false);
	assert.deepEqual(held.state.rows, []);
	assert.equal(held.state.pending?.kind, "choose-pack-multi", "original queue survives");
	const drained = processCommand(held.state, "500 gram");
	assert.deepEqual(rowsOf(drained), [["chini-1000", 2], ["chai-500", 3]]);
	assert.equal(drained.state.pending?.kind, "choose-pack-multi", "foreign multi now runs");
	const done = processCommand(drained.state, "1 kilo");
	assert.deepEqual(rowsOf(done), [["chini-1000", 2], ["chai-500", 3], ["namak-1000", 2], ["dal-1000", 3]]);
});

test("a second foreign order appends instead of overwriting the queued slot", () => {
	let s = seeded("chai 100 gram wale 4 packet aur 500 gram wale 2 packet likho");
	s = processCommand(s, "chai teen kar do").state;
	assert.equal(s.pending?.kind, "choose-pack");
	s = processCommand(s, "chini 1 kilo 2 packet").state;
	s = processCommand(s, "namak 1 kilo 3 packet").state;
	assert.equal(s.pending?.kind, "choose-pack");
	const done = processCommand(s, "sau gram");
	assert.deepEqual(rowsOf(done), [["chai-100", 3], ["chai-500", 2], ["chini-1000", 2], ["namak-1000", 3]]);
});

// --- compound loose weights sum (honest total, never first-pair-only) ---
test("compound loose weights sum to the total", () => {
	assert.deepEqual(rowsOf(processCommand(fresh(), "chini 1 kilo 500 gram")), [["chini-loose", 3]]);
	assert.deepEqual(rowsOf(processCommand(fresh(), "chini 2.5 kilo 500 gram")), [["chini-loose", 6]]);
	assert.deepEqual(rowsOf(processCommand(fresh(), "chini ek kilo 500 gram")), [["chini-loose", 3]]);
});

// --- two-decimal litres ---
test("1.25 litre binds a 1250 ml pack", () => {
	addCatalogItem({ name: "sarso", aliases: ["mustard"], devanagari: ["सरसों"], packs: [{ id: "sarso-1250ml", pack: 1250, unit: "ml" }] });
	try {
		const r = processCommand(fresh(), "sarso 1.25 litre ke 2 packet likho");
		assert.deepEqual(rowsOf(r), [["sarso-1250ml", 2]]);
	} finally { cleanup("sarso"); }
});

// --- basket-archetype seeds are orderable ---
test("seeded atta/dal/tel/biscuit order by voice today", () => {
	assert.deepEqual(rowsOf(processCommand(fresh(), "dal 1 kilo ke 2 packet likho")), [["dal-1000", 2]]);
	assert.deepEqual(rowsOf(processCommand(fresh(), "tel 1 litre ke 2 packet likho")), [["tel-1000ml", 2]]);
	assert.deepEqual(rowsOf(processCommand(fresh(), "atta 2 kilo")), [["atta-loose", 4]]);
	assert.deepEqual(rowsOf(processCommand(fresh(), "biscuit 10 wala 3 packet likho")), [["biscuit-10rs", 3]]);
	assert.deepEqual(rowsOf(processCommand(fresh(), "biscuit 5 wala 2 packet likho")), [["biscuit-5rs", 2]]);
});

test("devanagari remove/add forms normalize (हटा/जोड़/छः)", () => {
	const s = seeded("chai 100 gram wale 4 packet aur 500 gram wale 2 packet likho");
	assert.deepEqual(rowsOf(processCommand(s, "पहला वाला हटा दो")), [["chai-500", 2]]);
	const one = seeded("chai 100 gram wale 4 packet likho");
	assert.deepEqual(rowsOf(processCommand(one, "दस पैकेट और जोड़ दो")), [["chai-100", 14]]);
	assert.deepEqual(rowsOf(processCommand(one, "चाय चार नहीं छः कर दो")), [["chai-100", 6]]);
});

test("devanagari-digit decimal loose binds the decimal (round 13 major)", () => {
	assert.deepEqual(rowsOf(processCommand(fresh(), "चीनी २.५ किलो")), [["chini-loose", 5]]);
});

test("'panch sau gram' compound sums with kilo (round 13 minor)", () => {
	assert.deepEqual(rowsOf(processCommand(fresh(), "chini 1 kilo panch sau gram")), [["chini-loose", 3]]);
});

test("foreign auto-resolving multi during queue is held and applied (round 13 major)", () => {
	let s = processCommand(fresh(), "do packet chini aur chai teen packet").state;
	assert.equal(s.pending?.kind, "choose-pack-multi");
	const held = processCommand(s, "namak 2 packet aur atta 1 packet");
	assert.equal(held.changed, false);
	assert.deepEqual(held.state.rows, []);
	assert.equal(held.state.pending?.kind, "choose-pack-multi");
	const drained = processCommand(held.state, "500 gram");
	assert.deepEqual(rowsOf(drained), [["chini-1000", 2], ["chai-500", 3], ["namak-1000", 2], ["atta-1000", 1]]);
});

test("devanagari litre maps to litre (U22 card follow-up, round 14)", () => {
	assert.deepEqual(rowsOf(processCommand(fresh(), "तेल 1 लीटर के 2 पैकेट लिखो")), [["tel-1000ml", 2]]);
});

test("more brand lines record: tata namak, aashirvaad atta, fortune tel, parle/britannia biscuit", () => {
	assert.deepEqual(rowsOf(processCommand(fresh(), "tata namak 1 kilo ke 2 packet likho")), [["tata-namak-1000", 2]]);
	assert.deepEqual(rowsOf(processCommand(fresh(), "aashirvaad atta 5 kilo ke 1 packet likho")), [["aashirvaad-atta-5000", 1]]);
	assert.deepEqual(rowsOf(processCommand(fresh(), "fortune tel 1 litre ke 2 packet likho")), [["fortune-tel-1000ml", 2]]);
	assert.deepEqual(rowsOf(processCommand(fresh(), "parle biscuit 5 wala 4 packet likho")), [["parle-biscuit-5rs", 4]]);
	assert.deepEqual(rowsOf(processCommand(fresh(), "britannia biscuit 10 wala 3 packet likho")), [["britannia-biscuit-10rs", 3]]);
	assert.deepEqual(rowsOf(processCommand(fresh(), "tata dal 500 gram ke 2 packet likho")), [["tata-dal-500", 2]]);
});

test("unknown brand is teachable through the catalog-add offer", () => {
  try {
	const offered = processCommand(fresh(), "pg chai do packet");
	assert.equal(offered.state.pending?.kind, "catalog-add");
	assert.equal(offered.state.pending?.name, "pg chai");
	const accepted = processCommand(offered.state, "haan");
	const done = processCommand(accepted.state, "100 gram");
	assert.deepEqual(rowsOf(done), [["pg chai-100", 2]]);
	const again = processCommand(done.state, "pg chai 100 gram ke 2 packet likho");
	assert.equal(again.state.pending, null, "taught brand orders without a question the second time");
	assert.deepEqual(rowsOf(processCommand(done.state, "pg tea 100 gram ke 2 packet likho")), [["pg chai-100", 2]], "taught brand inherits the base item alias surface");
  } finally {
	catalogItems.splice(catalogItems.findIndex((i) => i.name === "pg chai"), 1);
	for (let i = catalog.length - 1; i >= 0; i--) if (catalog[i].name === "pg chai") catalog.splice(i, 1);
  }
});

test("fraction of a named pack becomes loose weight; bare half of the only pack too", () => {
	assert.deepEqual(rowsOf(processCommand(fresh(), "chai 100 gram wala aadha packet")), [["chai-loose", 1]]);
	assert.deepEqual(rowsOf(processCommand(fresh(), "chai 500 gram wala aadha packet")), [["chai-loose", 5]]);
	assert.deepEqual(rowsOf(processCommand(fresh(), "namak aadha packet")), [["namak-loose", 1]]);
	// Multi-pack item without a pack reference still asks, changes nothing.
	const asked = processCommand(fresh(), "chai aadha packet likho");
	assert.equal(asked.changed, false);
	assert.match(asked.reply, /Kitne packet/);
});

test("variant-first multi keeps the generic clause generic (round 16 major)", () => {
	const r = processCommand(fresh(), "tata chai 100 gram ke 2 packet aur chai 500 gram ke 3 packet likho");
	assert.deepEqual(rowsOf(r), [["tata-chai-100", 2], ["chai-500", 3]]);
	const rev = processCommand(fresh(), "chai 500 gram ke 3 packet aur tata chai 100 gram ke 2 packet likho");
	assert.deepEqual(rowsOf(rev), [["chai-500", 3], ["tata-chai-100", 2]]);
});

test("trailing wale on a loose-only weight still orders loose (round 16 minor)", () => {
	assert.deepEqual(rowsOf(processCommand(fresh(), "chini 500 gram wale")), [["chini-loose", 1]]);
});

test("sized unknown-brand order teaches on haan without re-asking pack", () => {
  try {
	// Alias second token does not teach sized (canonical token required):
	const aliasForm = processCommand(fresh(), "pg tea 100 gram ke 2 packet likho");
	assert.equal(aliasForm.changed, false);
	assert.deepEqual(aliasForm.state.rows, []);
	const offered = processCommand(fresh(), "pg chai 100 gram ke 2 packet likho");
	assert.equal(offered.state.pending?.kind, "catalog-add");
	assert.equal(offered.state.pending?.name, "pg chai");
	assert.deepEqual(offered.state.rows, []);
	const done = processCommand(offered.state, "haan");
	assert.deepEqual(rowsOf(done), [["pg chai-100", 2]]);
	assert.equal(done.state.pending, null);
  } finally {
	catalogItems.splice(catalogItems.findIndex((i) => i.name === "pg chai"), 1);
	for (let i = catalog.length - 1; i >= 0; i--) if (catalog[i].name === "pg chai") catalog.splice(i, 1);
  }
});

test("tombstoned taught brand rejects instead of degrading to generic (round 18 minor)", () => {
	addCatalogItem({ name: "pg chai", aliases: ["pg tea"], devanagari: ["पीजी चाय"], packs: [{ id: "pg chai-100", pack: 100, unit: "g" }] });
	try {
		catalogItems.find((i) => i.name === "pg chai").tombstoned = true;
		const r = processCommand(fresh(), "pg chai 100 gram ke 2 packet likho");
		assert.equal(r.changed, false);
		assert.deepEqual(r.state.rows, []);
	} finally {
		catalogItems.splice(catalogItems.findIndex((i) => i.name === "pg chai"), 1);
		for (let i = catalog.length - 1; i >= 0; i--) if (catalog[i].name === "pg chai") catalog.splice(i, 1);
	}
});

test("taught brand token does not leak into unrelated orders (round 18 minor)", () => {
	addCatalogItem({ name: "pg chai", aliases: ["pg tea"], devanagari: ["पीजी चाय"], packs: [{ id: "pg chai-100", pack: 100, unit: "g" }] });
	try {
		const leak = processCommand(fresh(), "pg tel 500 ml ke 2 packet likho");
		assert.equal(leak.changed, false);
		assert.deepEqual(leak.state.rows, []);
		const own = processCommand(fresh(), "pg chai 100 gram ke 2 packet likho");
		assert.deepEqual(rowsOf(own), [["pg chai-100", 2]]);
	} finally {
		catalogItems.splice(catalogItems.findIndex((i) => i.name === "pg chai"), 1);
		for (let i = catalog.length - 1; i >= 0; i--) if (catalog[i].name === "pg chai") catalog.splice(i, 1);
	}
});

test("tombstoned item name refuses the add offer explicitly (finding 196)", () => {
	const item = catalogItems.find((i) => i.name === "namak");
	item.tombstoned = true;
	try {
		const r = processCommand(fresh(), "namak do packet");
		assert.equal(r.state.pending, null);
		assert.deepEqual(r.state.rows, []);
		assert.match(r.reply, /band hai/);
	} finally { item.tombstoned = false; }
});
