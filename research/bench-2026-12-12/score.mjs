// Score benchmark transcripts through the real order engine.
// Run from repo root: node research/bench-2026-12-12/score.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { initialState, processCommand } from "../../public/engine.js";

const transcripts = JSON.parse(readFileSync(new URL("./transcripts.json", import.meta.url), "utf8"));
const utterances = JSON.parse(readFileSync(new URL("./utterances.json", import.meta.url), "utf8"));

const C100 = { id: "chai-100", name: "chai", pack: 100, unit: "g", quantity: 4 };
const C500 = { id: "chai-500", name: "chai", pack: 500, unit: "g", quantity: 2 };
const seeded = (rows) => initialState({ id: "sharma-draft", rows: rows.map((r) => ({ ...r })) });
const rowsOf = (state) => state.rows.map((r) => [r.id, r.quantity]);

const CASES = {
  "01": { seed: () => initialState(null), expect: [["chai-100", 4]], kind: "exact" },
  "02": { seed: () => initialState(null), expect: [["chai-500", 2]], kind: "exact" },
  "03": { seed: () => initialState(null), expect: [["chini-1000", 2]], kind: "exact" },
  "04": { seed: () => initialState(null), expect: [["chai-100", 4], ["chai-500", 2]], kind: "exact" },
  "05": { seed: () => initialState(null), expect: [], kind: "clarification" },
  "06": { seed: () => seeded([C100]), expect: [["chai-100", 4]], kind: "save" },
  "07": { seed: () => initialState(null), expect: [], kind: "safe-reject" },
  // Cases 08-10 became exact AFTER the product-gaps grammar batch
  // (12 Dec 2026): anchored negation, relative add, draft-local voice
  // remove. Pre-batch summaries (all safe-reject) are in scores.pool2.json.
  "08": { seed: () => seeded([C100]), expect: [["chai-100", 6]], kind: "exact" },
  "09": { seed: () => seeded([C100]), expect: [["chai-100", 14]], kind: "exact" },
  "10": { seed: () => seeded([C100, C500]), expect: [["chai-500", 2]], kind: "exact" },
};

function classify(caseId, result) {
  const { kind, expect } = CASES[caseId];
  const rows = rowsOf(result.state);
  const same = JSON.stringify(rows) === JSON.stringify(expect);
  if (kind === "exact") return same ? "exact" : "miss";
  if (kind === "clarification") return result.state.pending && same ? "clarification" : "miss";
  if (kind === "save") return result.save && same ? "save-ok" : "miss";
  return same ? "safe-reject" : "WRONG-MUTATION";
}

const summary = {};
const detail = {};
for (const [clip, engines] of Object.entries(transcripts)) {
  const caseId = clip.slice(0, 2);
  detail[clip] = { utterance: utterances[caseId] ?? "(human row)", engines: {} };
  for (const engine of ["shruti", "openai", "whisper_base", "whisper_base_hi", "maya", "whisper_turbo", "indicconformer"]) {
    const text = engines[engine];
    if (typeof text !== "string") {
      detail[clip].engines[engine] = { outcome: "error", error: engines[`${engine}_error`] ?? "missing" };
      continue;
    }
    if (!(caseId in CASES)) {
      detail[clip].engines[engine] = { transcript: text, outcome: "human-row (transcript only)" };
      continue;
    }
    try {
      const result = processCommand(CASES[caseId].seed(), text);
      const outcome = classify(caseId, result);
      detail[clip].engines[engine] = { transcript: text, outcome, rows: rowsOf(result.state), reply: result.reply };
      summary[engine] ??= {};
      summary[engine][outcome] = (summary[engine][outcome] ?? 0) + 1;
    } catch (e) {
      detail[clip].engines[engine] = { transcript: text, outcome: "scorer-error", error: String(e) };
    }
  }
}

writeFileSync(new URL("./scores.json", import.meta.url), JSON.stringify({ summary, detail }, null, 2));
console.log(JSON.stringify(summary, null, 2));
