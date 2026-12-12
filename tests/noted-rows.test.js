import { test } from "node:test";
import assert from "node:assert/strict";
import {
	initialState,
	processCommand,
	validateSaved,
	structuredRows,
	sameRows,
	removeRow,
	openingReply,
	acknowledgeReadback,
	promoteNotedRow,
} from "../public/engine.js";
import { serializeCustomerOrders, readCustomerOrders } from "../public/customer-orders.js";
import { formatDraftForRecovery } from "../public/draft-safety.js";
import { toHindiSpeech } from "../public/speech-text.js";
import { catalogItems, catalog } from "../public/catalog.js";

// T33 (OD-K sub-decision B, owner-directed "now"): a declined catalog add in
// customer mode keeps what the customer asked for as a noted row — what was
// heard, never counted, never a structured order until the item is added
// through the catalog-add flow (finding 157).

const customer = () => initialState(null, "customer");

const offerFor = (state, text) => processCommand(state, text);

test("declining the add offer in customer mode keeps the ask as a noted row", () => {
	const offer = offerFor(customer(), "besan ke 3 packet");
	assert.equal(offer.state.pending?.kind, "catalog-add");
	const declined = processCommand(offer.state, "nahi");
	assert.equal(declined.state.pending, null);
	assert.equal(declined.state.rows.length, 1);
	assert.deepEqual(declined.state.rows[0], {
		kind: "noted",
		id: "note-besan-1",
		name: "besan",
		quantity: 3,
	});
	assert.equal(declined.changed, true, "a noted row is draft content");
	assert.equal(declined.observed, "besan", "the decline still feeds the inbox");
	assert.match(declined.reply, /note mein likh liya/);
	assert.ok(!declined.reply.includes("Koi badlav nahi hua"), "a noted row is a change; the no-change guarantee must not claim otherwise");
});

test("a second note for the same name gets its own id", () => {
	let state = customer();
	state = processCommand(state, "besan ke 3 packet").state;
	state = processCommand(state, "nahi").state;
	state = processCommand(state, "besan ke 1 packet").state;
	// The fresh utterance during the pending abandons the offer and applies —
	// besan is still not in the catalog, so a new offer is raised instead.
	const fresh = processCommand(state, "nahi");
	assert.equal(fresh.state.rows.length, 2);
	assert.notEqual(fresh.state.rows[0].id, fresh.state.rows[1].id);
});

test("declining at the pack stage notes the originally heard quantity", () => {
	let state = customer();
	state = processCommand(state, "besan ke 3 packet").state;
	state = processCommand(state, "haan").state;
	assert.equal(state.pending?.kind, "catalog-add-pack");
	const declined = processCommand(state, "nahi");
	assert.equal(declined.state.pending, null);
	assert.deepEqual(declined.state.rows[0], {
		kind: "noted",
		id: "note-besan-1",
		name: "besan",
		quantity: 3,
	});
});

test("cancel abandons the offer in customer mode without noting", () => {
	let state = customer();
	state = processCommand(state, "besan ke 3 packet").state;
	const cancelled = processCommand(state, "cancel");
	assert.equal(cancelled.state.pending, null);
	assert.equal(cancelled.state.rows.length, 0);
	assert.equal(cancelled.observed, "besan");
});

test("a restock decline keeps today's behaviour: inbox only, no noted row", () => {
	let state = initialState(null);
	state = processCommand(state, "besan ke 3 packet").state;
	const declined = processCommand(state, "nahi");
	assert.equal(declined.state.rows.length, 0);
	assert.equal(declined.observed, "besan");
});

test("structuredRows counts order rows and skips noted rows", () => {
	const rows = [
		{ id: "chai-100", name: "chai", pack: 100, unit: "g", quantity: 2 },
		{ kind: "noted", id: "note-besan-1", name: "besan", quantity: 3 },
		{ kind: "noted", id: "note-ghee-1", name: "ghee", quantity: 1 },
	];
	assert.equal(structuredRows(rows).length, 1);
	assert.equal(structuredRows([]).length, 0);
});

test("readback speaks noted rows in their own phrasing", () => {
	let state = customer();
	state = processCommand(state, "chai 100 gram ke 2 packet").state;
	state = processCommand(state, "besan ke 3 packet").state;
	const read = processCommand(state, "nahi");
	const heard = processCommand(read.state, "list sunao");
	assert.match(heard.reply, /chai ke 2 packet/);
	assert.match(heard.reply, /besan note mein hai/);
});

test("the item count and the greeting never count notes as items", () => {
	let state = customer();
	state = processCommand(state, "chai 100 gram ke 2 packet").state;
	state = processCommand(state, "besan ke 3 packet").state;
	state = processCommand(state, "nahi").state;
	assert.equal(structuredRows(state.rows).length, 1, "one structured row");
	assert.equal(state.rows.length, 2, "the noted row rides in the same array");
	const greet = openingReply(state, "customer");
	assert.match(greet, /1 item/);
	assert.ok(!greet.includes("2 item"), "the note must not inflate the item count");
	const noteOnly = processCommand(customer(), "besan ke 3 packet").state;
	const noteOnlyDeclined = processCommand(noteOnly, "nahi").state;
	const notedGreeting = openingReply(noteOnlyDeclined, "customer");
	assert.match(notedGreeting, /note/);
	assert.ok(!notedGreeting.includes("pehla item"), "a noted-only draft must not greet as empty");
});

test("a noted-only customer draft saves, round-trips, and keeps the note", () => {
	let state = customer();
	state = processCommand(state, "besan ke 3 packet").state;
	state = processCommand(state, "nahi").state;
	state = acknowledgeReadback(state);
	const saved = processCommand(state, "draft save karo", { hasCustomerDetails: false });
	assert.equal(saved.save, true, "a noted-only draft is a meaningful customer order");
	const serialized = serializeCustomerOrders([{ uid: "u1", state: saved.state, name: "Anita", note: "" }]);
	const [record] = readCustomerOrders(serialized, null);
	assert.equal(record.state.rows[0].kind, "noted");
	assert.equal(record.state.rows[0].name, "besan");
	assert.equal(record.state.saved, true);
});

test("validateSaved accepts bounded noted rows and rejects malformed ones", () => {
	const note = { kind: "noted", id: "note-besan-1", name: "besan", quantity: 3 };
	assert.ok(validateSaved({ id: "customer-draft", rows: [note] }, "customer-draft"));
	assert.ok(
		validateSaved(
			{
				id: "customer-draft",
				rows: [
					{ id: "chai-100", name: "chai", pack: 100, unit: "g", quantity: 2 },
					note,
				],
			},
			"customer-draft",
		),
		"mixed drafts validate",
	);
	const cases = [
		{ ...note, name: "" },
		{ ...note, name: "b".repeat(41) },
		{ ...note, quantity: 0 },
		{ ...note, quantity: 1000 },
		{ ...note, kind: "Note" },
		{ ...note, id: "" },
	];
	for (const bad of cases)
		assert.equal(
			validateSaved({ id: "customer-draft", rows: [bad] }, "customer-draft"),
			null,
			`malformed note must fail: ${JSON.stringify(bad)}`,
		);
	// The structured bound stays: three seed SKUs cap structured rows.
	const tooMany = [1, 2, 3, 4].map((n) => ({ id: `chai-100-${n}`, name: "chai", pack: 100, unit: "g", quantity: 1 }));
	assert.equal(validateSaved({ id: "sharma-draft", rows: tooMany }, "sharma-draft"), null);
	// Notes are bounded separately.
	const elevenNotes = Array.from({ length: 11 }, (_, i) => ({ ...note, id: `note-x-${i}` }));
	assert.equal(validateSaved({ id: "customer-draft", rows: elevenNotes }, "customer-draft"), null);
	const tenNotes = Array.from({ length: 10 }, (_, i) => ({ ...note, id: `note-x-${i}` }));
	assert.ok(validateSaved({ id: "customer-draft", rows: tenNotes }, "customer-draft"));
	// Legacy records without kind fields validate exactly as before.
	assert.ok(validateSaved({ id: "sharma-draft", rows: [{ id: "chai-100", name: "chai", pack: 100, unit: "g", quantity: 4 }] }));
});

test("badge comparison and removal treat noted rows like draft content", () => {
	const a = [{ kind: "noted", id: "note-besan-1", name: "besan", quantity: 3 }];
	const b = [{ kind: "noted", id: "note-besan-1", name: "besan", quantity: 4 }];
	assert.ok(sameRows(a, a));
	assert.ok(!sameRows(a, b));
	const state = { rows: [...a], pending: null, saved: true, needsReadback: false, id: "customer-draft" };
	const removed = removeRow(state, "note-besan-1");
	assert.equal(removed.rows.length, 0);
	assert.equal(removed.saved, false, "removal unsaves the draft");
});

test("the recovery text marks a noted row as heard, not ordered", () => {
	const text = formatDraftForRecovery({
		mode: "customer",
		state: { rows: [{ kind: "noted", id: "note-besan-1", name: "besan", quantity: 3 }], pending: null },
		name: "Anita",
		note: "",
	});
	assert.match(text, /besan \| noted \| 3 packets/);
	assert.ok(!text.includes("undefined"), "a noted row has no pack size to print");
});

test("the noted phrasings stay inside the Hindi voice map", () => {
	assert.ok(toHindiSpeech("note mein likh liya"));
	assert.ok(toHindiSpeech("besan note mein hai.") === null, "an unmapped noted name still demotes honestly");
	assert.ok(toHindiSpeech("chai note mein hai."), "a mapped name speaks the note phrasing");
});

test("the eleventh decline refuses the note instead of creating an unloadable draft", () => {
	const names = ["besan", "ghee", "chawal", "maida", "sooji", "poha", "sabudana", "kaju", "badam", "kishmish", "hing"];
	let state = customer();
	for (const name of names) {
		state = processCommand(state, `${name} ke 3 packet`).state;
		state = processCommand(state, "nahi").state;
	}
	assert.equal(state.rows.filter((row) => row.kind === "noted").length, 10, "creation enforces the same bound validation does");
	const ser = serializeCustomerOrders([{ uid: "u1", state, name: "A", note: "" }]);
	assert.doesNotThrow(() => readCustomerOrders(ser, null), "a saved draft must always reload");
});

// Completion batch: the note's own Add affordance promotes the note through
// the add flow (the registered "promote via the add flow" clause), and a
// decline captures the original Devanagari form so the reply speaks from day
// one (the common ASR case — most transcripts arrive in Devanagari).


test("a decline captures the original Devanagari name when the utterance carried one", () => {
	// An unknown Devanagari word survives normalize() unchanged, so the noted
	// name itself is Devanagari — and Devanagari text passes the speech map
	// untouched, which is why the common ASR case speaks in the local voice
	// from day one. The captured form matters for mixed-script utterances.
	const offer = processCommand(customer(), "बेसन के 3 पैकेट");
	assert.equal(offer.state.pending?.kind, "catalog-add");
	const declined = processCommand(offer.state, "nahi");
	const note = declined.state.rows[0];
	assert.equal(note.name, "बेसन");
	assert.equal(note.devanagari, "बेसन", "the pre-normalization form rides on the note");
	assert.ok(toHindiSpeech(`${note.name} note mein hai.`), "a Devanagari-named note speaks in the local voice immediately");
	const roman = processCommand(customer(), "besan ke 3 packet").state;
	const romanDeclined = processCommand(roman, "nahi");
	assert.equal(romanDeclined.state.rows[0].devanagari, undefined, "a Roman-heard note captures no form it never had");
});

test("promote: the noted row graduates when its add flow completes", async () => {
	const { catalogItems, catalog } = await import("../public/catalog.js");
	let state = customer();
	state = processCommand(state, "ghee ke 3 packet").state;
	state = processCommand(state, "nahi").state;
	state = promoteNotedRow(state, state.rows[0].id);
	assert.equal(state.pending?.kind, "catalog-add");
	assert.equal(state.pending?.notedId, "note-ghee-1");
	try {
		state = processCommand(state, "haan").state;
		const done = processCommand(state, "500 gram");
		assert.equal(done.catalogAdded, "ghee");
		const ids = done.state.rows.map((row) => row.id);
		assert.ok(!ids.includes("note-ghee-1"), "the note graduated into the structured row");
		assert.ok(ids.includes("ghee-500"), "the structured row is in the draft");
		assert.equal(structuredRows(done.state.rows).length, 1);
	} finally {
		// The add mutates the module-global catalog; undo it so later tests see
		// ghee as unknown again (the catalog.test.js cleanup pattern).
		catalogItems.splice(catalogItems.findIndex((i) => i.name === "ghee"), 1);
		for (let i = catalog.length - 1; i >= 0; i--) if (catalog[i].name === "ghee") catalog.splice(i, 1);
	}
});

test("declining a promotion keeps the note — it already exists", () => {
	let state = customer();
	state = processCommand(state, "besan ke 3 packet").state;
	state = processCommand(state, "nahi").state;
	state = promoteNotedRow(state, state.rows[0].id);
	const declined = processCommand(state, "nahi");
	assert.equal(declined.state.pending, null);
	assert.equal(declined.state.rows.length, 1, "no duplicate note");
	assert.equal(declined.changed, false);
});

test("validateSaved accepts a bounded Devanagari form on a noted row", () => {
	const note = { kind: "noted", id: "n1", name: "besan", quantity: 3, devanagari: "बेसन" };
	assert.ok(validateSaved({ id: "customer-draft", rows: [note] }, "customer-draft"));
	assert.equal(validateSaved({ id: "customer-draft", rows: [{ ...note, devanagari: 7 }] }, "customer-draft"), null);
	assert.equal(validateSaved({ id: "customer-draft", rows: [{ ...note, devanagari: "ब".repeat(41) }] }, "customer-draft"), null);
});
