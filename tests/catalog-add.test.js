import { test } from "node:test";
import assert from "node:assert/strict";
import { initialState, processCommand, validateSaved } from "../public/engine.js";
import { catalog, catalogItems } from "../public/catalog.js";

const fresh = () => initialState(null);

function cleanup(name) {
  catalogItems.splice(catalogItems.findIndex((i) => i.name === name), 1);
  for (let i = catalog.length - 1; i >= 0; i--) if (catalog[i].name === name) catalog.splice(i, 1);
}

test("out-of-catalog reject offers an active add, and haan+pack completes it (T30)", () => {
  const r1 = processCommand(fresh(), "jeera 2 packet likho");
  assert.deepEqual(r1.state.rows, [], "the reject itself changes nothing");
  assert.match(r1.reply, /add kar dun/i, "the reject must end in the add offer");
  assert.equal(r1.state.pending?.kind, "catalog-add");
  assert.equal(r1.state.pending?.name, "jeera");

  const r2 = processCommand(r1.state, "haan");
  assert.match(r2.reply, /kitne gram/i, "haan must ask the pack size");
  assert.equal(r2.state.pending?.kind, "catalog-add-pack");

  const r3 = processCommand(r2.state, "1 kilo");
  assert.deepEqual(r3.state.rows.map((x) => [x.id, x.quantity]), [["jeera-1000", 2]], "original order applies after the add");
  assert.equal(r3.catalogAdded, "jeera");
  assert.ok(validateSaved({ id: "sharma-draft", rows: [{ id: "jeera-1000", name: "jeera", pack: 1000, unit: "g", quantity: 2 }] }));
  cleanup("jeera");
});

test("cancel during the add offer records an observation and adds nothing (T31 feed)", () => {
  const r1 = processCommand(fresh(), "jeera 2 packet likho");
  const r2 = processCommand(r1.state, "cancel");
  assert.equal(r2.observed, "jeera");
  assert.equal(r2.state.pending, null);
  assert.deepEqual(r2.state.rows, []);
  assert.equal(catalog.some((r) => r.name === "jeera"), false);
});

test("a fresh order during the offer clears it and applies normally (no silent drop)", () => {
  const r1 = processCommand(fresh(), "jeera 2 packet likho");
  const r2 = processCommand(r1.state, "chai 100 gram ke 4 packet likho");
  assert.equal(r2.state.pending, null);
  assert.deepEqual(r2.state.rows.map((x) => [x.id, x.quantity]), [["chai-100", 4]]);
});

test("mixed supported+unsupported gets no add offer (existing retry prompt stands)", () => {
  const r = processCommand(fresh(), "chai 100 gram ke 4 packet aur jeera 1 kilo ke 2 packet likho");
  assert.equal(r.state.pending, null);
  assert.deepEqual(r.state.rows, []);
});

test("mixed supported+unsupported count-first gets no offer (falsifying form)", () => {
  const r = processCommand(fresh(), "4 packet chai aur 2 packet jeera likho");
  assert.equal(r.state.pending, null);
  assert.deepEqual(r.state.rows, []);
});

test("gibberish during the offer re-asks instead of silently dropping it", () => {
  const r1 = processCommand(fresh(), "jeera 2 packet likho");
  const r2 = processCommand(r1.state, "kuch bhi");
  assert.equal(r2.state.pending?.kind, "catalog-add");
  assert.match(r2.reply, /add kar dun/i);
  assert.equal(r2.observed, undefined);
});

test("pack-stage cancel also feeds the observations inbox", () => {
  const r1 = processCommand(fresh(), "jeera 2 packet likho");
  const r2 = processCommand(r1.state, "haan");
  const r3 = processCommand(r2.state, "cancel");
  assert.equal(r3.observed, "jeera");
  assert.equal(r3.state.pending, null);
});

test("devanagari product outside the static map completes the full add flow", () => {
  try {
    const r1 = processCommand(fresh(), "मसाला 2 packet likho");
    assert.equal(r1.state.pending?.kind, "catalog-add");
    const r2 = processCommand(r1.state, "haan");
    const r3 = processCommand(r2.state, "500 gram");
    assert.deepEqual(r3.state.rows.map((x) => [x.id, x.quantity]), [["मसाला-500", 2]]);
    assert.equal(r3.catalogAdded, "मसाला");
  } finally {
    cleanup("मसाला");
  }
});

test("fall-through to a fresh order leaves no observed feed", () => {
  const r1 = processCommand(fresh(), "jeera 2 packet likho");
  const r2 = processCommand(r1.state, "chai 100 gram ke 4 packet likho");
  assert.equal(r2.observed, undefined);
  assert.equal(r2.catalogAdded, undefined);
});

test("finding 166 seam: declining the offer feeds the observations inbox", () => {
  const offered = processCommand(fresh(), "jeera do packet");
  assert.equal(offered.state.pending?.kind, "catalog-add");
  // The generic cancel path must not shadow the catalog-add decline.
  const cancelled = processCommand(offered.state, "cancel");
  assert.equal(cancelled.observed, "jeera", "cancel-decline records the word");
  assert.equal(cancelled.state.pending, null);
  // The natural decline word declines instead of re-asking forever.
  const offered2 = processCommand(fresh(), "jeera do packet");
  const declined = processCommand(offered2.state, "nahi");
  assert.equal(declined.observed, "jeera", "nahi declines and records");
  assert.equal(declined.state.pending, null);
  assert.match(declined.reply, /add nahi kiya/);
});
