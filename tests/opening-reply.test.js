// The opening reply is the first thing a shopkeeper reads. It must describe the
// draft that is already on screen, not a draft that does not exist.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { catalog, initialState, openingReply } from "../public/engine.js";

const row = (id, quantity) => ({ ...catalog.find((item) => item.id === id), quantity });

test("an empty restock draft asks for the first item", () => {
	assert.equal(openingReply(initialState()), "Bolkar apna pehla item batayein. Your draft will appear here.");
});

test("an empty customer draft asks for a customer item", () => {
	assert.equal(openingReply(initialState(), "customer"), "Customer ka item batayein. Review this draft before saving.");
});

test("a saved draft is reported as saved with its item count", () => {
	const state = { ...initialState(), rows: [row("chai-100", 4), row("chai-500", 2)], saved: true };
	const reply = openingReply(state);
	assert.match(reply, /\b2 item\b/);
	assert.match(reply, /save hai/);
});

test("an unsaved draft is reported as unsaved", () => {
	const state = { ...initialState(), rows: [row("chini-1000", 3)], saved: false };
	const reply = openingReply(state);
	assert.match(reply, /\b1 item\b/);
	assert.match(reply, /save nahi hua/);
});

test("a draft with rows never asks for the first item", () => {
	// Finding 93: a reload with two saved items still said "apna pehla item".
	for (const saved of [true, false]) {
		const state = { ...initialState(), rows: [row("chai-100", 4), row("chai-500", 2)], saved };
		assert.doesNotMatch(openingReply(state), /pehla item/);
	}
});

test("the static markup default matches the empty restock reply", async () => {
	const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
	const defaultReply = html.match(/<p id="reply">([\s\S]*?)<\/p>/)?.[1] ?? "";
	const plain = defaultReply.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
	assert.equal(plain, openingReply(initialState()));
});

test("app.js sets the opening reply on load and on a mode switch", async () => {
	const app = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
	const calls = app.match(/openingReply\(state, mode\)/g) ?? [];
	assert.equal(calls.length, 2, "one call on load, one in switchMode");
	assert.match(app, /setText\("reply", openingReply\(state, mode\)\);\s*\nrender\(\);/);
});
