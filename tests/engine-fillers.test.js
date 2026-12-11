import { test } from "node:test";
import assert from "node:assert/strict";
import {
	catalog,
	initialState,
	itemFor,
	processCommand,
	removeRow,
	setRowQuantity,
} from "../public/engine.js";

test("hesitation sounds do not reject a good order", () => {
	const result = processCommand(
		initialState(),
		"umm arre chai sau gram wale char packet likho accha",
	);
	assert.deepEqual(result.state.rows.map((row) => [row.pack, row.quantity]), [[100, 4]]);
	assert.equal(result.state.pending, null);
});

test("a filler never hides an unknown product", () => {
	const state = initialState();
	const result = processCommand(state, "umm atta do packet yaar");
	assert.match(result.reply.toLowerCase(), /catalog mein nahi hai/);
	assert.deepEqual(result.state, state);
});

test("item names come from the catalog, so a new SKU needs no new regex", () => {
	const extra = { id: "namak-100", name: "namak", pack: 100, unit: "g" };
	catalog.push(extra);
	try {
		assert.deepEqual(itemFor("namak sau gram"), ["namak"]);
	} finally {
		catalog.pop();
	}
	assert.deepEqual(itemFor("namak sau gram"), []);
});

test("item synonyms still resolve to one catalog name", () => {
	assert.deepEqual(itemFor("tea 500 gram"), ["chai"]);
	assert.deepEqual(itemFor("sugar 1 kilo"), ["chini"]);
});

test("a row quantity is corrected on screen without speech", () => {
	const state = processCommand(initialState(), "chai 100 gram wale 4 packet likho").state;
	const saved = { ...state, saved: true };
	const next = setRowQuantity(saved, saved.rows[0].id, 7);
	assert.equal(next.rows[0].quantity, 7);
	assert.equal(next.rows[0].pack, 100, "the pack size must not change");
	assert.equal(next.saved, false, "an edited draft is unsaved again");
	assert.equal(saved.rows[0].quantity, 4, "the old state must not change");
	// A pending clarification about the old value would be stale.
	const pending = { ...saved, pending: { kind: "missing-quantity", item: saved.rows[0], changes: [] } };
	assert.equal(setRowQuantity(pending, saved.rows[0].id, 2).pending, null);
});

test("an invalid quantity leaves the draft unchanged", () => {
	const state = processCommand(initialState(), "chai 100 gram wale 4 packet likho").state;
	const id = state.rows[0].id;
	for (const bad of [0, -1, 1000, 2.5, Number.NaN, "4"])
		assert.equal(setRowQuantity(state, id, bad), state, `rejects ${bad}`);
	assert.equal(setRowQuantity(state, "unknown-id", 3), state);
	assert.equal(setRowQuantity(state, id, 4), state, "the same quantity changes nothing");
});

test("a catalog item passes the unexpected-word guard, so a new SKU works", () => {
	catalog.push({ id: "namak-100", name: "namak", pack: 100, unit: "g" });
	try {
		const result = processCommand(initialState(), "namak 100 gram wale 2 packet likho");
		assert.deepEqual(result.state.rows.map((row) => [row.name, row.pack, row.quantity]), [["namak", 100, 2]]);
	} finally {
		catalog.pop();
	}
});

test("reply examples come from the catalog", () => {
	catalog.push({ id: "namak-100", name: "namak", pack: 100, unit: "g" });
	try {
		const unknown = processCommand(initialState(), "kal subah laana hai").reply;
		assert.match(unknown, /Chai ya chini ya namak/);
		const unsized = processCommand(initialState(), "chai");
		assert.match(unsized.reply, /100 gram, 500 gram ya 1 kilo/);
	} finally {
		catalog.pop();
	}
});

test("a row can be removed on screen without speech", () => {
	const state = processCommand(initialState(), "chai 100 gram wale 4 packet likho").state;
	assert.equal(state.rows.length, 1);
	const next = removeRow(state, state.rows[0].id);
	assert.deepEqual(next.rows, []);
	assert.equal(next.saved, false);
	assert.equal(state.rows.length, 1, "the old state must not change");
	assert.equal(removeRow(state, "unknown-id"), state);
});
