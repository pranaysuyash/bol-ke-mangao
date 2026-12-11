import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const css = await readFile(new URL("../public/style.css", import.meta.url), "utf8");

// Reads the last rule body for a selector in a CSS segment, so a later block
// overrides an earlier one as the cascade does. The selector match starts at a
// line start, so `.intro` does not also match `.intro h1`.
function rule(segment, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`, "g");
  let last = null;
  let match = null;
  while ((match = pattern.exec(segment)) !== null) last = match;
  return last ? last[1].replace(/\s+/g, " ").trim() : "";
}

// Joins every `@media (max-width: 700px)` block, so a rule may sit in the first
// block or in a later one.
function mediaBlock(width) {
  const marker = `@media (max-width: ${width}px)`;
  const bodies = [];
  let start = css.indexOf(marker);
  assert.notEqual(start, -1, `${marker} is missing`);
  while (start !== -1) {
    const open = css.indexOf("{", start);
    let depth = 0;
    let end = -1;
    for (let index = open; index < css.length; index += 1) {
      if (css[index] === "{") depth += 1;
      if (css[index] === "}") depth -= 1;
      if (depth === 0) { end = index; break; }
    }
    assert.notEqual(end, -1, `${marker} has no closing brace`);
    bodies.push(css.slice(open + 1, end));
    start = css.indexOf(marker, end);
  }
  return bodies.join("\n");
}

// Finding 90: the two-column grid stretched the draft card past its content.
test("each card keeps its own height on a wide screen", () => {
  const base = css.slice(0, css.indexOf("@media"));
  assert.match(rule(base, ".layout"), /align-items: start;/);
});

// Finding 92: at 390 px the record control sat below brand, hero, supplier card
// and mode tabs. Counter mode puts the task first and the banner last.
test("a phone shows the record card before the page banner", () => {
  const mobile = mediaBlock(700);
  assert.match(rule(mobile, "main"), /display: flex;/);
  assert.match(rule(mobile, "main"), /flex-direction: column;/);
  assert.match(rule(mobile, ".mode-picker"), /order: 1;/);
  assert.match(rule(mobile, ".layout"), /order: 2;/);
  assert.match(rule(mobile, ".intro"), /order: 3;/);
});

// Direction A, task order: the reply and LAST HEARD left the draft card, so the
// reply sits one screen below the record control, not after the whole draft.
test("the app reply sits below the record card, before the draft card", async () => {
  const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
  const voice = html.indexOf('class="voice card"');
  const reply = html.indexOf('class="reply" aria-live="polite"');
  const heard = html.indexOf("LAST HEARD");
  const order = html.indexOf('class="order card"');
  assert.ok(voice >= 0 && reply >= 0 && heard >= 0 && order >= 0, "a page region is missing");
  assert.ok(voice < reply, "the reply must open after the record card");
  assert.ok(reply < heard, "LAST HEARD must follow the reply");
  assert.ok(heard < order, "the reply and LAST HEARD must close before the draft card");
});

// The move must not weaken what the page says about an unproven readback: the
// user still confirms on screen and can still copy the draft.
test("the draft card keeps the readback review and copy controls", async () => {
  const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
  const order = html.indexOf('class="order card"');
  const review = html.indexOf('id="review-readback"');
  assert.ok(review > order, "the review button must stay inside the draft card");
  assert.match(html, /I reviewed the draft on screen/);
  assert.match(html, /Show draft text to copy/);
});

// A wide screen keeps two columns: the record card and the reply in the left
// column, and the draft card spanning the right one.
test("a wide screen keeps the reply under the record card", () => {
  const wide = css.slice(css.lastIndexOf("@media (min-width: 701px)"));
  assert.notEqual(wide, css, "the wide-screen block is missing");
  assert.match(rule(wide, ".voice"), /grid-column: 1;/);
  assert.match(rule(wide, ".heard-reply"), /grid-row: 2;/);
  assert.match(rule(wide, ".order"), /grid-column: 2;/);
});

// The record card kept the try-saying example and the transcript field in the
// open card, which pushed the reply and the draft far below the record control.
test("the example and the transcript sit in the help disclosure", async () => {
  const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
  const details = html.match(/<details class="voice-help"[\s\S]*?<\/details>/)?.[0] ?? "";
  assert.ok(details.includes('class="example"'), "the try-saying example belongs in the help disclosure");
  assert.ok(details.includes('id="transcript"'), "the transcript field belongs in the help disclosure");
  assert.equal((html.match(/id="transcript"/g) || []).length, 1, "one transcript field");
  const mic = html.slice(html.indexOf('<div class="microphone">'));
  assert.ok(mic.indexOf('class="example"') < mic.indexOf("</details>"), "the example must not sit in the open card");
});

// A closed disclosure would swallow the focus call that sends the user to the
// transcript field, so that path must open the disclosure first.
test("a failure opens the help disclosure before it focuses the transcript", async () => {
  const app = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
  assert.match(app, /function focusTranscript\(\) \{\s*\n\s*\$\("voice-help"\)\.open = true;\s*\n\s*\$\("transcript"\)\.focus\(\);/);
  assert.equal((app.match(/\$\("transcript"\)\.focus\(\);/g) || []).length, 1, "one focus path, and it opens the disclosure first");
});

// The visual order change must not reorder the document, because a reader meets
// the page title first in the markup.
test("the markup keeps the banner before the record card", async () => {
  const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
  const intro = html.indexOf('class="intro"');
  const voice = html.indexOf('class="voice card"');
  assert.ok(intro >= 0 && voice >= 0);
  assert.ok(intro < voice, "the intro section must stay before the record card in the DOM");
});
