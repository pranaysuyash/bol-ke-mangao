// Hands-free voice coverage probe (12 Dec 2026): run plausible shopkeeper
// phrases through the live engine from fresh/seeded states and classify.
import { initialState, processCommand, acknowledgeReadback } from "../../public/engine.js";

const C100 = { id: "chai-100", name: "chai", pack: 100, unit: "g", quantity: 4 };
const C500 = { id: "chai-500", name: "chai", pack: 500, unit: "g", quantity: 2 };
const seeded = (rows = [C100]) => acknowledgeReadback(initialState({ id: "sharma-draft", rows: rows.map((r) => ({ ...r })) }));
const fresh = () => initialState(null);
const custSeeded = () => acknowledgeReadback(initialState({ id: "customer-draft", rows: [{ ...C100 }] }, "customer"));

const CASES = [
  // label, seedFn, phrase, options
  ["save-bare", seeded, "save karo", {}],
  ["save-draft", seeded, "draft save karo", {}],
  ["save-only", seeded, "save", {}],
  ["save-kardo", seeded, "save kar do", {}],
  ["save-devanagari", seeded, "ड्राफ्ट सेव करो।", {}],
  ["save-please", seeded, "please draft save karo", {}],
  ["add-basic", fresh, "chai 100 gram ke 4 packet likho", {}],
  ["add-hinglish", fresh, "do packet chini ek kilo wali", {}],
  ["add-bhaiya", fresh, "bhaiya do packet chini aur teen packet chai chahiye", {}],
  ["add-multi-product", fresh, "chai 100 gram 4 packet aur chini 1 kilo 2 packet likho", {}],
  ["ambiguous", seeded, "chai teen kar do", {}],
  ["clarify-100", () => pendingState(), "100 gram", {}],
  ["clarify-sau", () => pendingState(), "sau gram wali", {}],
  ["clarify-chhoti", () => pendingState(), "chhoti wali", {}],
  ["clarify-badi", () => pendingState(), "badi wali", {}],
  ["correct-exact", () => seeded([C100]), "chai 100 gram 6 packet kar do", {}],
  ["correct-negation", () => seeded([C100]), "chai ke chaar nahi chhe kar do", {}],
  ["add-more-relative", () => seeded([C100]), "das packet aur jod do", {}],
  ["qty-subtract", () => seeded([C100]), "2 kam kar do", {}],
  ["remove-voice", () => seeded([C100, C500]), "pehle wala hata do", {}],
  ["remove-item", () => seeded([C100]), "chai hata do", {}],
  ["cancel", () => pendingState(), "cancel", {}],
  ["undo-phrase", () => seeded([C100]), "galti ho gayi wapas karo", {}],
  ["note-plain", custSeeded, "note kal subah lena hai", { hasCustomerDetails: true }],
  ["note-number", custSeeded, "note number 2 kilo chini", { hasCustomerDetails: true }],
  ["note-karo", custSeeded, "note karo kal subah lena hai", { hasCustomerDetails: true }],
  ["name-plain", custSeeded, "customer ka naam Anita", { hasCustomerDetails: true }],
  ["name-plus-item", custSeeded, "customer ka naam Anita chai 100 gram 4 packet", { hasCustomerDetails: true }],
  ["mode-customer", fresh, "customer order", {}],
  ["mode-restock", fresh, "restock", {}],
  ["new-order", custSeeded, "naya order banao", { hasCustomerDetails: true }],
  ["delete-voice", custSeeded, "delete karo", { hasCustomerDetails: true }],
  ["stop-phrase", fresh, "ruk jao", {}],
  ["haan-confirm", () => pendingState(), "haan", {}],
  ["half-qty", fresh, "chai aadha kilo 2 packet likho", {}],
  ["fraction-qty", fresh, "chini aadha kilo wala 1 packet likho", {}],
];

function pendingState() {
  const s = seeded([C100, C500]);
  return processCommand(s, "chai teen kar do").state;
}

for (const [label, seedFn, phrase, opts] of CASES) {
  const before = seedFn();
  const beforeRows = JSON.stringify(before.rows.map((r) => [r.id, r.quantity]));
  let result;
  try {
    result = processCommand(before, phrase, opts);
  } catch (e) {
    console.log(`${label.padEnd(18)} ERROR ${e.message}`);
    continue;
  }
  const afterRows = JSON.stringify(result.state.rows.map((r) => [r.id, r.quantity]));
  const changed = afterRows !== beforeRows;
  const tag = result.save ? "SAVE" : result.state.pending ? "PENDING" : changed ? "CHANGED" : "no-change";
  console.log(`${label.padEnd(18)} ${tag.padEnd(9)} rows:${beforeRows} -> ${afterRows} | ${JSON.stringify(phrase)} => ${JSON.stringify(result.reply)}`);
}
