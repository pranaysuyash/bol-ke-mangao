import { test } from "node:test";
import assert from "node:assert/strict";
import { createDeviceCopies } from "../public/device-copy.js";
import { editCustomerField, savedCopy, seedCopies, storageRefreshPlan } from "../public/copy-sync.js";
import { initialState, recordMatches } from "../public/engine.js";

const row = { id: "chai-100", name: "chai", pack: 100, unit: "g", quantity: 4 };
const savedState = () => initialState({ id: "customer-draft", rows: [row] }, "customer");
const order = (name = "Anita", note = "") => ({ uid: "fixture-anita", name, note, state: savedState() });

test("a customer save writes the rows, the name and the note", () => {
  const copy = savedCopy({ mode: "customer", state: savedState(), customer: order("Ravi", "Evening") });
  assert.deepEqual(copy.rows, [row]);
  assert.equal(copy.name, "Ravi");
  assert.equal(copy.note, "Evening");
  assert.equal(recordMatches(copy.rows, order("Ravi", "Evening"), copy), true);
});

test("a restock save writes the rows only", () => {
  const state = initialState({ id: "sharma-draft", rows: [row] });
  const copy = savedCopy({ mode: "restock", state });
  assert.deepEqual(copy.rows, [row]);
  assert.equal("name" in copy, false, "a restock draft has no name or note");
  assert.equal(recordMatches(copy.rows, null, copy), true);
});

test("a reload rebuilds every copy from the stored records", () => {
  const copies = seedCopies(createDeviceCopies(), {
    restockSaved: false,
    restockState: initialState(),
    customers: [order("Anita")],
  });
  assert.equal(copies.read("restock"), null, "no stored restock draft means no copy");
  const copy = copies.read("fixture-anita");
  assert.equal(copy.name, "Anita");
  assert.deepEqual(copy.rows, [row]);
  // The rebuilt copy is the one the badge compares with, so a reload reads saved.
  assert.equal(recordMatches(savedState().rows, order("Anita"), copy), true);
  assert.equal(editCustomerField(copies, order("Anita"), "name", "Anita").state.saved, true);
});

test("a typed name compares with that record's copy and a revert needs no save", () => {
  const copies = seedCopies(createDeviceCopies(), {
    restockSaved: false,
    restockState: initialState(),
    customers: [order("Anita")],
  });
  const renamed = editCustomerField(copies, order("Anita"), "name", "Ravi");
  assert.equal(renamed.name, "Ravi");
  assert.equal(renamed.state.saved, false, "a different name is not saved");
  const reverted = editCustomerField(copies, renamed, "name", "Anita");
  assert.equal(reverted.state.saved, true, "the stored name needs no new save");
  const noted = editCustomerField(copies, reverted, "note", "Evening");
  assert.equal(noted.state.saved, false, "a different note is not saved");
  assert.equal(copies.read("fixture-anita").name, "Anita", "an edit never moves the saved copy");
});

test("an order with no copy never claims a save", () => {
  const copies = createDeviceCopies();
  const edited = editCustomerField(copies, order("Anita"), "name", "Anita");
  assert.equal(edited.state.saved, false);
});

test("storage refresh: other keys are ignored, a clear (null key) counts", () => {
  const base = {customerKey: "orders", busy: false, recording: false, unsaved: false};
  assert.equal(storageRefreshPlan({...base, key: "bol-ke-mangao-draft"}), "ignore");
  assert.equal(storageRefreshPlan({...base, key: "orders"}), "rebuild");
  assert.equal(storageRefreshPlan({...base, key: null}), "rebuild", "delete-all in another tab is a customer-key change");
});

test("storage refresh: unsaved or busy work is notified, never rebuilt over", () => {
  const base = {key: "orders", customerKey: "orders", busy: false, recording: false, unsaved: false};
  assert.equal(storageRefreshPlan({...base, unsaved: true}), "notify");
  assert.equal(storageRefreshPlan({...base, busy: true}), "notify");
  assert.equal(storageRefreshPlan({...base, recording: true}), "notify");
});

test("storage refresh: precedence — ignore beats busy, null key with unsaved notifies", () => {
  assert.equal(storageRefreshPlan({key: "other", customerKey: "orders", busy: true, recording: true, unsaved: true}), "ignore");
  assert.equal(storageRefreshPlan({key: null, customerKey: "orders", busy: false, recording: false, unsaved: true}), "notify");
});
