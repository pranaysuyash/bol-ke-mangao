import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog, catalogItems, addCatalogItem } from "../public/catalog.js";
import { initialState, processCommand, validateSaved } from "../public/engine.js";
import { formatDraftForRecovery } from "../public/draft-safety.js";

const fresh = () => initialState(null);
function cleanup(name) {
  catalogItems.splice(catalogItems.findIndex((i) => i.name === name), 1);
  for (let i = catalog.length - 1; i >= 0; i--) if (catalog[i].name === name) catalog.splice(i, 1);
}

// --- OD-A pick 1: packet-class seeds are orderable as data ---
test("seeded packet rows order: namak 1kg and chai 250g", () => {
  const namak = processCommand(fresh(), "namak 1 kilo ke 2 packet likho");
  assert.deepEqual(namak.state.rows.map((r) => [r.id, r.quantity]), [["namak-1000", 2]]);
  const chai = processCommand(fresh(), "chai 250 gram ke 4 packet likho");
  assert.deepEqual(chai.state.rows.map((r) => [r.id, r.quantity]), [["chai-250", 4]]);
});

// --- OD-A pick 2: parser generalization (litres + price points) ---
test("litre packs parse by volume and match unit-aware rows", () => {
  addCatalogItem({ name: "sarso", aliases: ["mustard"], devanagari: ["सरसों"], packs: [{ id: "sarso-1000ml", pack: 1000, unit: "ml" }] });
  try {
    const r = processCommand(fresh(), "sarso 1 litre ke 2 packet likho");
    assert.deepEqual(r.state.rows.map((x) => [x.id, x.quantity]), [["sarso-1000ml", 2]]);
    const half = processCommand(fresh(), "sarso 500 ml 1 packet likho");
    assert.equal(half.changed, false, "no 500ml tel row exists yet, so nothing applies");
  } finally { cleanup("sarso"); }
});

test("price-point packs parse by rupee label; 500 wala stays a gram pack", () => {
  addCatalogItem({ name: "namkeen", aliases: [], devanagari: ["नमकीन"], packs: [{ id: "namkeen-10rs", pack: 10, unit: "rs" }] });
  try {
    const r = processCommand(fresh(), "namkeen 10 wala 4 packet likho");
    assert.deepEqual(r.state.rows.map((x) => [x.id, x.quantity]), [["namkeen-10rs", 4]]);
    const chai = processCommand(fresh(), "chai 500 wala 2 packet likho");
    assert.deepEqual(chai.state.rows.map((x) => [x.id, x.quantity]), [["chai-500", 2]]);
  } finally { cleanup("namkeen"); }
});

// --- OD-A pick 3: loose-by-weight rows ---
test("loose chini orders by weight without the packet word", () => {
  const r = processCommand(fresh(), "chini 2 kilo");
  assert.deepEqual(r.state.rows.map((x) => [x.id, x.quantity]), [["chini-loose", 4]]);
  assert.match(r.reply, /2 kilo chini/);
  const half = processCommand(fresh(), "chini 500 gram");
  assert.deepEqual(half.state.rows.map((x) => [x.id, x.quantity]), [["chini-loose", 1]]);
});

test("packet phrasing still means the packet row, not loose", () => {
  const r = processCommand(fresh(), "chini 1 kilo ke 2 packet likho");
  assert.deepEqual(r.state.rows.map((x) => [x.id, x.quantity]), [["chini-1000", 2]]);
});

test("loose rows validate by kind and render in recovery text", () => {
  const row = { id: "chini-loose", name: "chini", pack: 1000, unit: "g", kind: "loose", step: 500, quantity: 3 };
  assert.ok(validateSaved({ id: "sharma-draft", rows: [row] }));
  assert.equal(validateSaved({ id: "sharma-draft", rows: [{ ...row, kind: undefined }] }), null, "kind mismatch rejects");
  const text = formatDraftForRecovery({ mode: "restock", state: { rows: [row], pending: null } });
  assert.match(text, /loose/);
  assert.match(text, /1500 gram/);
});

test("chini packet clarification resolves despite the loose sibling row (blocker)", () => {
  const asked = processCommand(fresh(), "chini ke 2 packet");
  assert.equal(asked.state.pending?.kind, "choose-pack");
  assert.doesNotMatch(asked.reply, /1 kilo wale ya 1 kilo wale/, "no duplicate-label deadlock prompt");
  const answered = processCommand(asked.state, "1 kilo");
  assert.deepEqual(answered.state.rows.map((x) => [x.id, x.quantity]), [["chini-1000", 2]]);
});

test("decimal loose weights bind to the decimal, never the split token", () => {
  const r = processCommand(fresh(), "chini 2.5 kilo");
  assert.deepEqual(r.state.rows.map((x) => [x.id, x.quantity]), [["chini-loose", 5]]);
});

test("compound loose weights sum to the total (product-gaps batch)", () => {
  const r = processCommand(fresh(), "chini 1 kilo 500 gram");
  assert.deepEqual(r.state.rows.map((x) => [x.id, x.quantity]), [["chini-loose", 3]]);
});

test("rupay and millilitre spellings reach the parser", () => {
  addCatalogItem({ name: "namkeen", aliases: [], devanagari: ["नमकीन"], packs: [{ id: "namkeen-10rs", pack: 10, unit: "rs" }] });
  addCatalogItem({ name: "sarso", aliases: ["mustard"], devanagari: ["सरसों"], packs: [{ id: "sarso-500ml", pack: 500, unit: "ml" }] });
  try {
    const b = processCommand(fresh(), "namkeen 10 rupay wala 4 packet likho");
    assert.deepEqual(b.state.rows.map((x) => [x.id, x.quantity]), [["namkeen-10rs", 4]]);
    const t = processCommand(fresh(), "sarso 500 millilitre ke 2 packet likho");
    assert.deepEqual(t.state.rows.map((x) => [x.id, x.quantity]), [["sarso-500ml", 2]]);
  } finally { cleanup("namkeen"); cleanup("sarso"); }
});

test("decimal compound weights sum instead of ignoring the extra weight", () => {
  const r = processCommand(fresh(), "chini 2.5 kilo 500 gram");
  assert.deepEqual(r.state.rows.map((x) => [x.id, x.quantity]), [["chini-loose", 6]]);
});
