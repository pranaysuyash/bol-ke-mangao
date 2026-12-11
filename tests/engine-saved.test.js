import { test } from "node:test";
import assert from "node:assert/strict";
import {
	catalog,
	initialState,
	normalize,
	validateSaved,
} from "../public/engine.js";

test("a saved draft may hold one row per catalog item", () => {
	const rows = catalog.map((item) => ({ ...item, quantity: 1 }));
	assert.ok(validateSaved({ id: "sharma-draft", rows }));
	// The limit must follow the catalog, not a fixed number. Add a fourth SKU,
	// and a full draft must still load.
	const extra = { id: "namak-100", name: "namak", pack: 100, unit: "g" };
	catalog.push({ id: extra.id, name: extra.name, pack: extra.pack, unit: extra.unit });
	try {
		const full = [...rows, { ...extra, quantity: 2 }];
		assert.ok(
			validateSaved({ id: "sharma-draft", rows: full }),
			"a draft at the catalog limit must be readable",
		);
		assert.equal(
			validateSaved({ id: "sharma-draft", rows: [...full, { ...extra, id: "masala-100" }] }),
			null,
			"a row outside the catalog is rejected",
		);
		assert.equal(
			validateSaved({ id: "sharma-draft", rows: [...full, { ...extra }] }),
			null,
			"a duplicate row is rejected",
		);
	} finally {
		catalog.pop();
	}
});

test("Hindi normalisation keeps a longer word whole", () => {
	// "कर" is a mapped syllable inside "करना". A substring rewrite breaks the word.
	assert.equal(normalize("करना"), "करना");
	assert.equal(normalize("बोलके"), "बोलके");
	assert.equal(normalize("चाय"), "chai");
	assert.equal(normalize("चाय के चार पैकेट"), "chai ke char packet");
});

test("initialState validates a saved draft instead of trusting its rows", () => {
	const row = { id: "chai-100", name: "chai", pack: 100, unit: "g", quantity: 2 };
	const valid = initialState({ id: "sharma-draft", rows: [row] });
	assert.equal(valid.saved, true);
	assert.deepEqual(valid.rows, [row]);
	assert.deepEqual(initialState().rows, []);
	assert.throws(
		() => initialState({ id: "sharma-draft", rows: [{ ...row, quantity: 0 }] }),
		/Saved draft is invalid/,
	);
	assert.throws(
		() => initialState({ id: "customer-draft", rows: [] }),
		/Saved draft is invalid/,
		"a restock load must not accept a customer draft",
	);
	assert.equal(
		initialState({ id: "customer-draft", rows: [row] }, "customer").id,
		"customer-draft",
	);
});
