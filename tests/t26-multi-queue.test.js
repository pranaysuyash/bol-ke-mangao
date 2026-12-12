import { test } from "node:test";
import assert from "node:assert/strict";
import { addCatalogItem, catalog, catalogItems } from "../public/catalog.js";
import { initialState, processCommand } from "../public/engine.js";

// T26 phase 1b (finding 125): an unsized multi-product packet request
// ("do packet chini aur teen packet chai") asks pack-by-pack in spoken
// order, stages resolved items without touching rows, and applies
// everything atomically when the queue drains. Single-choice items
// (chini/namak: one packet row) auto-stage instead of asking. Mixed
// sized+unsized clauses ride the same queue. Nothing here may mutate
// the draft mid-queue; cancel discards the whole queue.

const fresh = () => initialState(null);

function addChana() {
	addCatalogItem({
		name: "chana",
		aliases: ["chickpea"],
		devanagari: ["चना"],
		packs: [
			{ id: "chana-500", pack: 500, unit: "g" },
			{ id: "chana-1000", pack: 1000, unit: "g" },
		],
	});
}
function cleanupChana() {
	catalogItems.splice(catalogItems.findIndex((i) => i.name === "chana"), 1);
	for (let i = catalog.length - 1; i >= 0; i--)
		if (catalog[i].name === "chana") catalog.splice(i, 1);
}

test("unsized multi: single-choice chini auto-stages, chai is asked, then both apply atomically", () => {
	const asked = processCommand(fresh(), "do packet chini aur teen packet chai");
	assert.equal(asked.changed, false, "nothing applies while clarification is open");
	assert.deepEqual(asked.state.rows, []);
	const pend = asked.state.pending;
	assert.equal(pend?.kind, "choose-pack-multi");
	assert.deepEqual(pend.staged.map((r) => [r.id, r.quantity]), [["chini-1000", 2]]);
	assert.deepEqual(pend.queue.map((q) => [q.name, q.quantity]), [["chai", 3]]);
	const done = processCommand(asked.state, "500 gram");
	assert.equal(done.state.pending, null);
	assert.deepEqual(done.state.rows.map((r) => [r.id, r.quantity]), [["chini-1000", 2], ["chai-500", 3]]);
	assert.equal(done.changed, true);
});

test("two askable items are asked in spoken order, applying only at the drain", () => {
	addChana();
	try {
		const asked = processCommand(fresh(), "chai teen packet aur chana do packet");
		assert.equal(asked.state.pending?.kind, "choose-pack-multi");
		assert.deepEqual(asked.state.pending.queue.map((q) => q.name), ["chai", "chana"]);
		const mid = processCommand(asked.state, "250 gram");
		assert.deepEqual(mid.state.rows, [], "first answer stages, never applies");
		assert.deepEqual(mid.state.pending.queue.map((q) => q.name), ["chana"]);
		assert.deepEqual(mid.state.pending.staged.map((r) => [r.id, r.quantity]), [["chai-250", 3]]);
		const done = processCommand(mid.state, "1 kilo");
		assert.equal(done.state.pending, null);
		assert.deepEqual(done.state.rows.map((r) => [r.id, r.quantity]), [["chai-250", 3], ["chana-1000", 2]]);
	} finally { cleanupChana(); }
});

test("cancel discards the whole queue and leaves rows untouched", () => {
	const asked = processCommand(fresh(), "do packet chini aur teen packet chai");
	const cancelled = processCommand(asked.state, "cancel");
	assert.equal(cancelled.state.pending, null);
	assert.deepEqual(cancelled.state.rows, []);
	assert.equal(cancelled.changed, false);
});

test("an answer with no matching pack re-asks without staging anything", () => {
	const asked = processCommand(fresh(), "do packet chini aur teen packet chai");
	const wrong = processCommand(asked.state, "2 kilo");
	assert.equal(wrong.changed, false);
	assert.deepEqual(wrong.state.rows, []);
	assert.equal(wrong.state.pending?.kind, "choose-pack-multi");
	assert.deepEqual(wrong.state.pending.queue.map((q) => q.name), ["chai"]);
});

test("an out-of-order item answer is acknowledged, not absorbed", () => {
	addChana();
	try {
		const asked = processCommand(fresh(), "chai teen packet aur chana do packet");
		const early = processCommand(asked.state, "chana 1 kilo");
		assert.equal(early.changed, false);
		assert.deepEqual(early.state.rows, []);
		assert.equal(early.state.pending.queue[0].name, "chai", "spoken order is kept");
		assert.match(early.reply, /Pehle chai/);
	} finally { cleanupChana(); }
});

test("an extra spoken quantity is refused during the queue (finding 128 guard)", () => {
	const asked = processCommand(fresh(), "do packet chini aur teen packet chai");
	const refused = processCommand(asked.state, "500 gram 6 packet");
	assert.equal(refused.changed, false);
	assert.deepEqual(refused.state.rows, []);
	assert.equal(refused.state.pending?.kind, "choose-pack-multi");
});

test("relative answers resolve the current queue item", () => {
	const asked = processCommand(fresh(), "do packet chini aur teen packet chai");
	const done = processCommand(asked.state, "chhoti wali");
	assert.deepEqual(done.state.rows.map((r) => [r.id, r.quantity]), [["chini-1000", 2], ["chai-100", 3]]);
});

test("mixed sized + unsized: the sized clause stages and the unsized single-choice auto-stages", () => {
	const r = processCommand(fresh(), "chai 500 gram ke do packet aur chini teen packet");
	assert.equal(r.state.pending, null, "no question remains, so it applies in one turn");
	assert.deepEqual(r.state.rows.map((x) => [x.id, x.quantity]), [["chai-500", 2], ["chini-1000", 3]]);
});

test("mixed sized + unsized askable: asks only about the unsized item, then applies both", () => {
	const asked = processCommand(fresh(), "chini 1 kilo ke 2 packet aur chai teen packet");
	assert.equal(asked.state.pending?.kind, "choose-pack-multi");
	assert.deepEqual(asked.state.pending.staged.map((r) => [r.id, r.quantity]), [["chini-1000", 2]]);
	assert.deepEqual(asked.state.pending.queue.map((q) => q.name), ["chai"]);
	const done = processCommand(asked.state, "100 gram");
	assert.deepEqual(done.state.rows.map((r) => [r.id, r.quantity]), [["chini-1000", 2], ["chai-100", 3]]);
});

test("all single-choice unsized multi applies immediately without asking", () => {
	const r = processCommand(fresh(), "chini 2 packet aur namak 3 packet");
	assert.equal(r.state.pending, null);
	assert.deepEqual(r.state.rows.map((x) => [x.id, x.quantity]), [["chini-1000", 2], ["namak-1000", 3]]);
	assert.equal(r.requestedItems, undefined, "applied items must not linger as unresolved request chips (review round 9)");
});

test("duplicate unsized items still reject honestly with no pending", () => {
	const r = processCommand(fresh(), "chai 2 packet aur chai 3 packet");
	assert.equal(r.changed, false);
	assert.deepEqual(r.state.rows, []);
	assert.equal(r.state.pending, null);
});

test("unsupported unsized multi keeps today's summary reject (no queue, no offer)", () => {
	const r = processCommand(fresh(), "besan 2 packet aur chai teen packet");
	assert.equal(r.changed, false);
	assert.deepEqual(r.state.rows, []);
	assert.equal(r.state.pending, null);
	assert.match(r.reply, /Besan catalog mein nahi hai/);
});

test("a complete foreign order during the queue is held and applies after the drain (finding 159)", () => {
	addChana();
	try {
		let s = processCommand(fresh(), "chai teen packet aur chana do packet").state;
		const queued = processCommand(s, "namak 1 kilo ke 2 packet likho");
		assert.equal(queued.changed, false);
		assert.deepEqual(queued.state.rows, []);
		assert.equal(queued.state.pending?.queued, "namak 1 kilo ke 2 packet likho");
		s = processCommand(queued.state, "500 gram").state;
		assert.equal(s.pending?.kind, "choose-pack-multi");
		const done = processCommand(s, "1 kilo");
		assert.equal(done.state.pending, null);
		assert.deepEqual(
			done.state.rows.map((r) => [r.id, r.quantity]),
			[["chai-500", 3], ["chana-1000", 2], ["namak-1000", 2]],
		);
	} finally { cleanupChana(); }
});

test("save and gibberish during the queue never save and never drop the queue", () => {
	const asked = processCommand(fresh(), "do packet chini aur teen packet chai");
	for (const text of ["draft save karo", "kuch bhi bula"]) {
		const r = processCommand(asked.state, text);
		assert.equal(r.save, undefined, text);
		assert.equal(r.changed, false, text);
		assert.equal(r.state.pending?.kind, "choose-pack-multi", text);
		assert.deepEqual(r.state.rows, [], text);
	}
});

test("customer mode runs the same queue without supplier wording", () => {
	const asked = processCommand(initialState(null, "customer"), "2 packet chai aur 3 packet chini");
	assert.equal(asked.state.pending?.kind, "choose-pack-multi");
	const done = processCommand(asked.state, "500 gram");
	assert.deepEqual(done.state.rows.map((r) => [r.id, r.quantity]), [["chai-500", 2], ["chini-1000", 3]]);
	assert.doesNotMatch(done.reply, /Sharma/);
});
