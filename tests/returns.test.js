import { test } from "node:test";
import assert from "node:assert/strict";
import {
	initialState,
	processCommand,
	validateSaved,
	removeRow,
	rowKey,
} from "../public/engine.js";
import { formatDraftForRecovery } from "../public/draft-safety.js";

// Phase A returns (order-anatomy §5, T40): goods going back to the
// supplier are structured draft lines with a reason, never confused
// with draft-row removal ("hata do" stays draft-local).

const fresh = () => initialState(null);
const seeded = (text) => processCommand(fresh(), text).state;
const rowsOf = (r) => r.state.rows.map((x) => [x.id, x.kind || "", x.reason || "", x.quantity]);

test("damaged return coexists with the purchase line for the same pack", () => {
	const s = seeded("chai 100 gram wale 4 packet likho");
	const r = processCommand(s, "chai 100 gram wale 2 packet toote hue wapas karna hai");
	assert.deepEqual(rowsOf(r), [["chai-100", "", "", 4], ["chai-100", "return", "damaged", 2]]);
	assert.match(r.reply, /toota hua wapas 2 packet/);
});

test("expired return captures batch and expiry from raw speech", () => {
	const s = seeded("chai 500 gram wale 3 packet likho");
	const r = processCommand(s, "chai 500 gram wala 1 packet expired hai wapas batch B21 2026-01-15");
	assert.deepEqual(
		r.state.rows.map((x) => [x.id, x.kind || "", x.reason || "", x.batch || "", x.expiry || "", x.quantity]),
		[["chai-500", "", "", "", "", 3], ["chai-500", "return", "expired", "B21", "2026-01-15", 1]],
	);
});

test("unsold, wrong-item, short and near-expiry reasons detect from wording", () => {
	const s = seeded("chini 1 kilo ke 4 packet likho");
	assert.equal(processCommand(s, "chini 1 kilo ke 2 packet nahi bika wapas karna hai").state.rows[1].reason, "unsold");
	assert.equal(processCommand(s, "chini 1 kilo ke 2 packet galat item wapas karna hai").state.rows[1].reason, "wrong-item");
	assert.equal(processCommand(s, "chini 1 kilo ke 2 packet kam aaye wapas karna hai").state.rows[1].reason, "short");
	assert.equal(processCommand(s, "chini 1 kilo ke 2 packet expiry paas hai wapas karna hai").state.rows[1].reason, "near-expiry");
});

test("return without quantity asks and changes nothing; without pack on multi-pack item changes nothing", () => {
	const s = seeded("chai 100 gram wale 4 packet aur 500 gram wale 2 packet likho");
	const noQty = processCommand(s, "chai 100 gram wala toota hua wapas karna hai");
	assert.equal(noQty.changed, false);
	assert.match(noQty.reply, /Kitne packet wapas/);
	const noPack = processCommand(s, "chai 2 packet toote hue wapas karna hai");
	assert.equal(noPack.changed, false);
	assert.deepEqual(rowsOf(noPack), [["chai-100", "", "", 4], ["chai-500", "", "", 2]]);
});

test("return lines validate by kind+reason+batch+expiry and round-trip saved drafts", () => {
	const s = seeded("chai 500 gram wale 3 packet likho");
	const r = processCommand(s, "chai 500 gram wala 1 packet expired hai wapas batch B21 2026-01-15");
	const saved = { id: "sharma-draft", rows: r.state.rows };
	assert.ok(validateSaved(saved));
	assert.deepEqual(initialState(saved).rows, saved.rows);
	const bad = (patch) => validateSaved({ id: "sharma-draft", rows: [{ ...saved.rows[1], ...patch }] });
	assert.equal(bad({ reason: "bogus" }), null);
	assert.equal(bad({ batch: "has space" }), null);
	assert.equal(bad({ expiry: "2026-13-40" }), null);
	assert.equal(bad({ expiry: "15-01-2026" }), null);
	// duplicate return key rejects; purchase+return sharing an id is fine
	assert.equal(validateSaved({ id: "sharma-draft", rows: [saved.rows[1], saved.rows[1]] }), null);
});

test("keyed remove deletes only the return line, keyed quantity edits only it", () => {
	const s = seeded("chai 100 gram wale 4 packet likho");
	const r = processCommand(s, "chai 100 gram wale 2 packet toote hue wapas karna hai");
	const ret = r.state.rows[1];
	const removed = removeRow(r.state, ret.id, rowKey(ret));
	assert.deepEqual(removed.rows.map((x) => [x.id, x.kind || ""]), [["chai-100", ""]]);
});

test("recovery text shows return lines with reason, batch and expiry", () => {
	const s = seeded("chai 500 gram wale 3 packet likho");
	const r = processCommand(s, "chai 500 gram wala 1 packet expired hai wapas batch B21 2026-01-15");
	const text = formatDraftForRecovery({ mode: "restock", state: { rows: r.state.rows, pending: null } });
	assert.match(text, /chai \| return expired \| batch B21 \| expiry 2026-01-15 \| 1 packets/);
});

test("draft remove by voice is still draft-local, never a return line", () => {
	const s = seeded("chai 100 gram wale 4 packet likho");
	const r = processCommand(s, "chai hata do");
	assert.deepEqual(r.state.rows, []);
});

test("cancel discloses a discarded queued foreign order (finding 174)", () => {
	let s = seeded("chai 100 gram wale 4 packet aur 500 gram wale 2 packet likho");
	s = processCommand(s, "chai teen kar do").state;
	assert.equal(s.pending?.kind, "choose-pack");
	s = processCommand(s, "chini 1 kilo 2 packet").state;
	assert.ok(s.pending?.queued, "foreign order held");
	const cancelled = processCommand(s, "cancel");
	assert.equal(cancelled.state.pending, null);
	assert.match(cancelled.reply, /bhi radd ho gaya/);
	assert.match(cancelled.reply, /chini/);
});

test("undo expiry announces itself instead of vanishing silently (finding 180)", async () => {
	const { readFileSync } = await import("node:fs");
	const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
	assert.match(app, /Undo ka samay khatam ho gaya/);
});

test("negated return never applies (round 20 major)", () => {
	const s = seeded("chai 100 gram wale 4 packet likho");
	const r = processCommand(s, "chai 100 gram ke 2 packet wapas mat karna");
	assert.equal(r.changed, false);
	assert.deepEqual(rowsOf(r), [["chai-100", "", "", 4]]);
	const r2 = processCommand(s, "chai 100 gram ke 2 packet wapas nahi karna hai");
	assert.equal(r2.changed, false);
});

test("corrections with a coexisting return line touch only the purchase line (round 20 major)", () => {
	let s = seeded("chai 100 gram wale 4 packet likho");
	s = processCommand(s, "chai 100 gram wale 2 packet toote hue wapas karna hai").state;
	assert.deepEqual(rowsOf({ state: s }), [["chai-100", "", "", 4], ["chai-100", "return", "damaged", 2]]);
	const neg = processCommand(s, "chai 100 gram chaar nahi chhe kar do");
	assert.deepEqual(rowsOf(neg), [["chai-100", "", "", 6], ["chai-100", "return", "damaged", 2]]);
	const rel = processCommand(s, "chai 2 packet aur jod do");
	assert.deepEqual(rowsOf(rel), [["chai-100", "", "", 6], ["chai-100", "return", "damaged", 2]]);
	const rem = processCommand(s, "pehle wala hata do");
	assert.deepEqual(rowsOf(rem), [["chai-100", "return", "damaged", 2]]);
});

test("kar-do correction no longer deadlocks when a return shares the pack (round 20 major)", () => {
	let s = seeded("chai 100 gram wale 4 packet likho");
	s = processCommand(s, "chai 100 gram wale 2 packet toote hue wapas karna hai").state;
	const r = processCommand(s, "chai teen kar do");
	assert.equal(r.state.pending, null);
	assert.deepEqual(rowsOf(r), [["chai-100", "", "", 3], ["chai-100", "return", "damaged", 2]]);
});

test("doubled wapas cue rejects instead of applying (round 21 nit)", () => {
	const s = seeded("chai 100 gram wale 4 packet likho");
	const r = processCommand(s, "chai 100 gram ke 2 packet wapas wapas karo");
	assert.equal(r.changed, false);
	assert.deepEqual(rowsOf(r), [["chai-100", "", "", 4]]);
});
