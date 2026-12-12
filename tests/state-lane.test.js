import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
const app = await readFile(new URL("../public/app.js", import.meta.url), "utf8");

function around(source, marker, length) {
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, `${marker} is missing`);
  return source.slice(start, start + length);
}

// Direction A, one state lane: the badge speaks about storage, the customer chip
// speaks about a list entry, and one promise sentence keeps the trust word
// `Draft only`. These tests hold that split, so a third state word cannot come
// back into the order line and a pending question cannot become a storage word.

test("the draft card holds one badge and it is the storage word", () => {
  assert.equal((html.match(/class="badge"/g) || []).length, 1, "the page must hold one badge");
  const order = html.indexOf('class="order card"');
  const badge = html.indexOf('class="badge"');
  assert.ok(badge > order, "the badge belongs to the draft card");
  assert.match(html.slice(badge, badge + 60), />NOT SAVED</);
});

test("a typed customer name or note uses the one record rule", () => {
  // The typed path goes through the tested copy-sync seam, which reads the copy
  // for that record and compares the whole record.
  assert.match(app, /editCustomerField\(deviceCopies, \{\.\.\.currentCustomer, state\}/, "the typed path compares the whole record");
  assert.match(app, /applyCustomerDetails\(currentCustomer, details, deviceCopy\(\)\)/, "the spoken path does the same");
  assert.doesNotMatch(app, /deviceCopies\.forget\(currentCustomer\.uid\)/, "a detail edit keeps the copy and compares it");
});

test("the badge is written from the saved flag only", () => {
  assert.match(app, /\$\("save-state"\)\.textContent = state\.saved \? "SAVED ON DEVICE" : "NOT SAVED";/);
  assert.doesNotMatch(app, /AWAITING CLARIFICATION/, "a pending question is not a storage state");
});

test("the order line carries context, not state", () => {
  const start = html.indexOf('class="supplier-line"');
  const line = html.slice(start, html.indexOf('id="restock-storage-error"'));
  assert.doesNotMatch(line, /Draft only/i);
  assert.doesNotMatch(line, /Not saved|Saved on device|Awaiting/i);
  assert.match(line, /id="order-label"/);
  assert.match(line, /id="order-for"/);
});

test("the promise sentence carries the one trust word", () => {
  assert.equal((html.match(/Draft only\./g) || []).length, 1, "one trust sentence, not a second state cue");
  const note = around(html, 'id="draft-note"', 200);
  assert.match(note, /Draft only\. This list stays on this device when saved\. No order is sent to Sharma ji\./);
  assert.match(app, /"Draft only\. This list stays on this device when saved\. No order is sent to Sharma ji\."/);
  assert.match(app, /"Draft only\. This draft stays on this device when saved\. No message is sent to the customer\."/);
});

test("the customer chip speaks about its own list entry", () => {
  const chip = around(app, 'button.className = "customer-choice"', 400);
  assert.match(chip, /aria-pressed/);
  assert.match(chip, /order\.state\.saved \? "Saved" : "Not saved"/);
  assert.ok(html.includes('id="customer-list"'), "the chips need the list lane");
});
