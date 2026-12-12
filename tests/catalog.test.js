import { test } from "node:test";
import assert from "node:assert/strict";
import { catalogItems, catalog, addCatalogItem, tombstoneCatalogItem, spokenCatalogWords } from "../public/catalog.js";
import { itemFor, normalize, processCommand, validateSaved } from "../public/engine.js";
import { formatDraftForRecovery } from "../public/draft-safety.js";

test("grouped schema flattens byte-identically to the legacy catalog", () => {
  assert.deepEqual(catalog, [
    { id: "chai-100", name: "chai", pack: 100, unit: "g" },
    { id: "chai-250", name: "chai", pack: 250, unit: "g" },
    { id: "chai-500", name: "chai", pack: 500, unit: "g" },
    { id: "chai-loose", name: "chai", pack: 100, unit: "g", kind: "loose", step: 50 },
    { id: "chini-1000", name: "chini", pack: 1000, unit: "g" },
    { id: "chini-loose", name: "chini", pack: 1000, unit: "g", kind: "loose", step: 500 },
    { id: "namak-1000", name: "namak", pack: 1000, unit: "g" },
    { id: "namak-loose", name: "namak", pack: 1000, unit: "g", kind: "loose", step: 500 },
    { id: "atta-1000", name: "atta", pack: 1000, unit: "g" },
    { id: "atta-loose", name: "atta", pack: 1000, unit: "g", kind: "loose", step: 500 },
    { id: "dal-500", name: "dal", pack: 500, unit: "g" },
    { id: "dal-1000", name: "dal", pack: 1000, unit: "g" },
    { id: "dal-loose", name: "dal", pack: 1000, unit: "g", kind: "loose", step: 500 },
    { id: "tel-500ml", name: "tel", pack: 500, unit: "ml" },
    { id: "tel-1000ml", name: "tel", pack: 1000, unit: "ml" },
    { id: "tata-chai-100", name: "tata chai", pack: 100, unit: "g" },
    { id: "tata-chai-250", name: "tata chai", pack: 250, unit: "g" },
    { id: "tata-chai-500", name: "tata chai", pack: 500, unit: "g" },
    { id: "lipton-chai-100", name: "lipton chai", pack: 100, unit: "g" },
    { id: "lipton-chai-250", name: "lipton chai", pack: 250, unit: "g" },
    { id: "lipton-chai-500", name: "lipton chai", pack: 500, unit: "g" },
    { id: "biscuit-5rs", name: "biscuit", pack: 5, unit: "rs" },
    { id: "biscuit-10rs", name: "biscuit", pack: 10, unit: "rs" },
    { id: "tata-namak-1000", name: "tata namak", pack: 1000, unit: "g" },
    { id: "aashirvaad-atta-1000", name: "aashirvaad atta", pack: 1000, unit: "g" },
    { id: "aashirvaad-atta-5000", name: "aashirvaad atta", pack: 5000, unit: "g" },
    { id: "tata-dal-500", name: "tata dal", pack: 500, unit: "g" },
    { id: "tata-dal-1000", name: "tata dal", pack: 1000, unit: "g" },
    { id: "fortune-tel-500ml", name: "fortune tel", pack: 500, unit: "ml" },
    { id: "fortune-tel-1000ml", name: "fortune tel", pack: 1000, unit: "ml" },
    { id: "parle-biscuit-5rs", name: "parle biscuit", pack: 5, unit: "rs" },
    { id: "britannia-biscuit-10rs", name: "britannia biscuit", pack: 10, unit: "rs" },
  ]);
  const chai = catalogItems.find((i) => i.name === "chai");
  assert.equal(chai.packs.length, 4);
  assert.ok(chai.aliases.includes("tea"));
  assert.ok(chai.devanagari.includes("चाय"));
  assert.ok(catalogItems.find((i) => i.name === "chini").aliases.includes("sugar"));
});

test("guard: every catalog name is reachable from each of its Devanagari forms (finding 129)", () => {
  for (const item of catalogItems) {
    assert.ok(item.devanagari.length > 0, `${item.name} needs a Devanagari form`);
    for (const form of item.devanagari) {
      assert.ok(itemFor(normalize(form)).includes(item.name), `${form} must reach ${item.name}`);
    }
  }
});

test("runtime add: a grouped item becomes orderable without code changes", () => {
  addCatalogItem({
    name: "haldi",
    aliases: ["turmeric"],
    devanagari: ["हल्दी"],
    provenance: "test-2026-12-12",
    packs: [{ id: "haldi-100", pack: 100, unit: "g" }],
  });
  try {
    assert.ok(catalog.some((r) => r.id === "haldi-100"));
    const r = processCommand(
      { rows: [], pending: null, needsReadback: false, id: "sharma-draft", saved: false },
      "haldi 100 gram ke 2 packet likho",
    );
    assert.deepEqual(r.state.rows.map((x) => [x.id, x.quantity]), [["haldi-100", 2]]);
    assert.ok(validateSaved({ id: "sharma-draft", rows: [{ id: "haldi-100", name: "haldi", pack: 100, unit: "g", quantity: 1 }] }));
  } finally {
    catalogItems.splice(catalogItems.findIndex((i) => i.name === "haldi"), 1);
    for (let i = catalog.length - 1; i >= 0; i--) if (catalog[i].id === "haldi-100") catalog.splice(i, 1);
  }
});

test("tombstone: recognition stops but saved rows stay valid (finding 158 rule)", () => {
  addCatalogItem({
    name: "mactor",
    aliases: [],
    devanagari: ["मैक्टर"],
    packs: [{ id: "mactor-100", pack: 100, unit: "g" }],
  });
  try {
    assert.ok(itemFor("mactor 100 gram").includes("mactor"));
    tombstoneCatalogItem("mactor");
    assert.equal(itemFor("mactor 100 gram").includes("mactor"), false, "tombstoned names no longer match speech");
    assert.ok(
      validateSaved({ id: "sharma-draft", rows: [{ id: "mactor-100", name: "mactor", pack: 100, unit: "g", quantity: 1 }] }),
      "a tombstoned SKU must not orphan saved drafts",
    );
  } finally {
    catalogItems.splice(catalogItems.findIndex((i) => i.name === "mactor"), 1);
    for (let i = catalog.length - 1; i >= 0; i--) if (catalog[i].id === "mactor-100") catalog.splice(i, 1);
  }
});

test("recovery text is unit-aware, not hardcoded grams (finding 163)", () => {
  const text = formatDraftForRecovery({
    mode: "restock",
    state: {
      rows: [
        { name: "chini", pack: 1000, unit: "g", quantity: 2 },
        { name: "chai", pack: 100, unit: "g", quantity: 4 },
      ],
      pending: null,
    },
  });
  assert.match(text, /1 kilo/);
  assert.match(text, /100 g/);
  assert.doesNotMatch(text, /1000 g/);
});

test("addCatalogItem validation: duplicates, bad packs, bad aliases throw before mutating", () => {
  const before = catalog.length;
  assert.throws(() => addCatalogItem({name: "duptest", packs: [{id: "d1", pack: 100, unit: "g"}, {id: "d1", pack: 200, unit: "g"}]}), /repeated/);
  assert.throws(() => addCatalogItem({name: "zeropack", packs: [{id: "z1", pack: 0, unit: "g"}]}));
  assert.throws(() => addCatalogItem({name: "badalias", aliases: "salt", packs: [{id: "b1", pack: 100, unit: "g"}]}));
  assert.throws(() => addCatalogItem({name: "chai", packs: [{id: "c9", pack: 100, unit: "g"}]}), /already exists/);
  assert.equal(catalog.length, before, "no partial append on validation failure");
});

test("runtime Devanagari forms reach their item through normalize (finding 129 wiring)", () => {
  addCatalogItem({name: "mactor", aliases: [], devanagari: ["मैक्टर"], packs: [{id: "mactor-100", pack: 100, unit: "g"}]});
  try {
    assert.ok(itemFor(normalize("मैक्टर 100 gram")).includes("mactor"), "runtime form not in the static map must still reach");
    assert.ok(itemFor("salt 100 gram").includes("mactor") === false);
  } finally {
    catalogItems.splice(catalogItems.findIndex((i) => i.name === "mactor"), 1);
    for (let i = catalog.length - 1; i >= 0; i--) if (catalog[i].id === "mactor-100") catalog.splice(i, 1);
  }
});

test("runtime-added items order by their declared alias", () => {
  addCatalogItem({name: "haldi", aliases: ["turmeric"], devanagari: ["हल्दी"], packs: [{id: "haldi-100", pack: 100, unit: "g"}]});
  try {
    const r = processCommand(
      { rows: [], pending: null, needsReadback: false, id: "sharma-draft", saved: false },
      "turmeric 100 gram ke 2 packet likho",
    );
    assert.deepEqual(r.state.rows.map((x) => [x.id, x.quantity]), [["haldi-100", 2]]);
  } finally {
    catalogItems.splice(catalogItems.findIndex((i) => i.name === "haldi"), 1);
    for (let i = catalog.length - 1; i >= 0; i--) if (catalog[i].id === "haldi-100") catalog.splice(i, 1);
  }
});

test("catalog-storage round-trips runtime additions and survives malformed bytes", async () => {
  const { persistCatalog, loadCatalog } = await import("../public/catalog-storage.js");
  const map = new Map();
  const storage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
  addCatalogItem({name: "jeera", aliases: ["cumin"], devanagari: ["जीरा"], packs: [{id: "jeera-100", pack: 100, unit: "g"}]});
  try {
    assert.equal(persistCatalog(storage), true);
    catalogItems.splice(catalogItems.findIndex((i) => i.name === "jeera"), 1);
    for (let i = catalog.length - 1; i >= 0; i--) if (catalog[i].name === "jeera") catalog.splice(i, 1);
    assert.equal(catalog.some((r) => r.name === "jeera"), false);
    assert.equal(loadCatalog(storage), 1, "one stored item restored");
    assert.ok(catalog.some((r) => r.id === "jeera-100"));
    assert.ok(itemFor("cumin 100 gram").includes("jeera"), "alias survives the round-trip");
  } finally {
    catalogItems.splice(catalogItems.findIndex((i) => i.name === "jeera"), 1);
    for (let i = catalog.length - 1; i >= 0; i--) if (catalog[i].name === "jeera") catalog.splice(i, 1);
  }
  storage.setItem("bol-ke-mangao-catalog-v1", "not json at all");
  assert.equal(loadCatalog(storage), 0, "malformed storage loads nothing and never throws");
});

// Finding 168 (OD-L option (a)): the schema's captured Devanagari forms are
// the spoken-output data for runtime vocabulary. The first form of each item
// is its pronunciation; an item without a captured form is absent, and that
// reply demotes honestly (finding-74 rule) instead of guessing a pronunciation.
test("spokenCatalogWords derives one pronunciation per item from captured forms", () => {
  const words = spokenCatalogWords();
  assert.equal(words.chai, "चाय");
  assert.equal(words.chini, "चीनी");
  const grown = spokenCatalogWords([
    { name: "chai", devanagari: ["चाय", "टाटा चाय"] },
    { name: "besan", devanagari: ["बेसन"] },
    { name: "namak", devanagari: [] },
  ]);
  assert.equal(grown.chai, "चाय", "the item's own form wins over brand compounds");
  assert.equal(grown.besan, "बेसन");
  assert.ok(!("namak" in grown), "no captured form means no guessed pronunciation");
});
