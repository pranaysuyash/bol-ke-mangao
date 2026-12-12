import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog, initialState, processCommand } from "../public/engine.js";

// Finding 168/D1 (T38): deterministic parser conformance fuzzing. A seeded
// generator mutates known-good utterances (token deletion/duplication/
// swap, filler injection, synonym and script swaps, quantity tweaks) and
// asserts the invariant family on every outcome: never throws, rows only
// ever name catalog ids with sane quantities, unchanged means unchanged,
// save never alters rows, and no mutation invents a SKU the seed did not
// contain. Deterministic seed: failures reproduce exactly.

function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SEEDS = [
  { text: "chai 100 gram ke 1 packet likho", ids: ["chai-100"] },
  { text: "chai 100 gram ke 4 packet likho", ids: ["chai-100"] },
  { text: "chai 100 gram ke 4 packet aur 500 gram ke 2 packet likho", ids: ["chai-100", "chai-500"] },
  { text: "chini 1 kilo ke 2 packet likho", ids: ["chini-1000", "chini-loose"] },
  { text: "chai 100 gram 4 packet aur chini 1 kilo 2 packet likho", ids: ["chai-100", "chini-1000"] },
  { text: "chai chaar nahi chhe kar do", ids: ["chai-100"] },
  { text: "pehle wala hata do", ids: ["chai-100"] },
];
const FILLERS = ["umm", "arre", "bhaiya", "suno", "yaar", "accha"];
const SWAPS = new Map([["chai", "tea"], ["tea", "chai"], ["chini", "sugar"], ["sugar", "chini"], ["4", "chaar"], ["2", "do"], ["चाय", "chai"], ["चीनी", "chini"], ["chai", "चाय"], ["chini", "चीनी"]]);
const PENDING_KINDS = new Set(["choose-pack", "missing-quantity", "choose-pack-multi", "catalog-add", "catalog-add-pack"]);

function mutate(rng, text) {
  const tokens = text.split(" ");
  const op = Math.floor(rng() * 7);
  const at = () => Math.floor(rng() * tokens.length);
  if (op === 0 && tokens.length > 2) tokens.splice(at(), 1); // delete
  else if (op === 1) tokens.splice(at(), 0, tokens[at()]); // duplicate
  else if (op === 2 && tokens.length > 2) { const i = at(); [tokens[i], tokens[i + 1]] = [tokens[i + 1], tokens[i]]; } // swap adjacent
  else if (op === 3) tokens.splice(at(), 0, FILLERS[Math.floor(rng() * FILLERS.length)]); // filler
  else if (op === 4) { const i = at(); if (SWAPS.has(tokens[i])) tokens[i] = SWAPS.get(tokens[i]); } // synonym/script swap
  else if (op === 5) { const i = at(); const n = Number(tokens[i]); if (Number.isInteger(n)) tokens[i] = rng() < 0.3 ? "1000" : String(Math.max(0, n + (rng() < 0.5 ? -1 : 1))); } // quantity tweak incl. bound probes (0 and 1000)
  else if (op === 6 && tokens.length > 3) tokens.splice(at(), 0, "aur"); // clause joiner
  return tokens.join(" ");
}

// The case loop is factored so the detector self-check can run the exact
// same battery against a deliberately broken facade (S3-style: the harness
// must fail a lying engine, not just pass a good one).
function runFuzzCases(engine, rng) {
  const catalogIds = new Set(catalog.map((r) => r.id));
  let cases = 0;
  for (let i = 0; i < 400; i++) {
    cases++;
    const seed = SEEDS[Math.floor(rng() * SEEDS.length)];
    const text = mutate(rng, seed.text);
    const state = initialState();
    let result;
    assert.doesNotThrow(() => { result = engine(state, text); }, `case ${i}: ${text}`);
    const { rows, pending } = result.state;
    const ids = rows.map((r) => r.id);
    assert.ok(ids.every((id) => catalogIds.has(id)), `case ${i} invented sku: ${text} -> ${ids}`);
    assert.equal(new Set(ids).size, ids.length, `case ${i} duplicate rows: ${text}`);
    for (const row of rows)
      assert.ok(Number.isInteger(row.quantity) && row.quantity >= 1 && row.quantity <= 999, `case ${i} bad quantity: ${text}`);
    if (!result.changed) assert.deepEqual(rows, state.rows, `case ${i} unchanged flag lied: ${text}`);
    // The other direction of the flag property (reconciliation salvage): a
    // changed flag on identical rows is the finding-127 lie from the other side.
    if (result.changed) assert.notDeepEqual(rows, state.rows, `case ${i} changed flag lied: ${text}`);
    if (result.save) assert.deepEqual(rows, state.rows, `case ${i} save altered rows: ${text}`);
    // The reply guarantee (finding 156): "Koi badlav nahi hua" must never
    // co-exist with a mutation.
    if (String(result.reply).includes("Koi badlav nahi hua"))
      assert.deepEqual(rows, state.rows, `case ${i} no-change guarantee on a changed turn: ${text}`);
    assert.ok(ids.every((id) => seed.ids.includes(id)), `case ${i} applied an unseeded sku: ${text} -> ${ids}`);
    assert.ok(pending === null || PENDING_KINDS.has(pending.kind), `case ${i} unknown pending kind: ${text}`);
  }
  return cases;
}

test("parser fuzz invariants hold over seeded mutations (T38)", () => {
  assert.equal(runFuzzCases(processCommand, mulberry32(20261212)), 400);
});

test("detector self-check: the harness fails a lying changed flag", () => {
  const lying = (state, text) => ({ ...processCommand(state, text), changed: true });
  assert.throws(() => runFuzzCases(lying, mulberry32(99)), /changed flag lied|unchanged flag lied/);
});

// Pending-stage fuzz (finding 159's property): while a clarification is open,
// a changed turn must be exactly the pending's own row — never a different
// item absorbed into it, never a second row riding along.
test("pending fuzz: a change is exactly the pending's own row", () => {
  const rng = mulberry32(20261213);
  const pendings = [
    {
      saved: { id: "sharma-draft", rows: [
        { id: "chai-100", name: "chai", pack: 100, unit: "g", quantity: 4 },
        { id: "chai-500", name: "chai", pack: 500, unit: "g", quantity: 2 },
      ] },
      ask: "chai teen kar do", item: "chai",
      answers: ["100 gram", "sau gram", "4 packet", "chhoti wali", "badi wali", "500 gram", "cancel", "haan"],
    },
    {
      saved: null,
      ask: "chai sau gram likho", item: "chai",
      answers: ["4 packet", "do packet", "chaar", "cancel", "haan", "chini 2 packet"],
    },
  ];
  for (const pending of pendings) {
    for (const answer of pending.answers) {
      const asked = initialState(pending.saved);
      const mid = processCommand(asked, pending.ask);
      assert.ok(mid.state.pending, `expected a pending after "${pending.ask}"`);
      for (let v = 0; v < 6; v++) {
        const text = v === 0 ? answer : mutate(rng, answer);
        const result = processCommand(mid.state, text);
        if (!result.changed) continue;
        const changedRows = result.state.rows.filter((row, index) => {
          const other = mid.state.rows[index];
          return !other || other.id !== row.id || other.quantity !== row.quantity;
        });
        assert.equal(changedRows.length, 1, `pending ${pending.ask} / "${text}": ${changedRows.length} rows changed`);
        assert.equal(changedRows[0].name, pending.item, `pending ${pending.ask} / "${text}": changed row is not the pending's item`);
      }
    }
  }
});
