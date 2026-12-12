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

// Finding 92 follow-up (C-06): the draft card starts below the record card at
// phone widths by design (task order), so draft state stays visible in a fixed
// bar instead of forcing the card into the first screen.
test("the draft-status bar is fixed, clears the home indicator, and jumps to the draft", async () => {
  const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
  assert.match(html, /id="draft-status-text"/);
  assert.match(html, /class="draft-status-link" href="#order-card"/);
  assert.match(html, /<section class="order card" id="order-card" tabindex="-1">/);
  const bar = rule(css, ".draft-status");
  assert.match(bar, /position: fixed;/);
  assert.match(bar, /bottom: 0;/);
  assert.match(bar, /env\(safe-area-inset-bottom/);
  assert.match(rule(css, ".draft-status-link"), /min-height: 44px;/);
  // Room at the foot of the page so the bar never covers the last controls.
  assert.match(rule(css, "main"), /padding-bottom:/);
});

// One state lane: the bar text is written by render() from the same state as
// the save badge, and it is not a live region competing with #status.
test("the draft-status bar reads the render state and stays out of the live channels", async () => {
  const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
  const app = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
  assert.match(app, /\$\("draft-status-text"\)\.textContent = `\$\{statusItems\}/);
  const barTag = html.match(/<div class="draft-status"[^>]*>/)?.[0] ?? "";
  assert.ok(barTag, "the draft-status bar exists");
  assert.doesNotMatch(barTag, /aria-live|role="status"/, "the bar is not a live channel");
  assert.match(html, /id="status" role="status"/, "the record card keeps its status line");
});

// Finding 184: the hand-off block is device plumbing, not task content — it
// renders only when there is a draft worth copying or exporting, mirroring
// the #saved-data gate. Council 5 measured 241 px of hand-off plumbing
// inside the empty fresh draft card (38% of the card) before this gate.
test("the draft-handoff block gates on draft content like the other new blocks", async () => {
  const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../public/style.css", import.meta.url), "utf8");
  const app = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
  assert.match(
    app,
    /\$\("draft-handoff"\)\.hidden = !\(state\.rows\.length > 0 \|\| \(customer && \(currentCustomer\.name \|\| currentCustomer\.note\)\)\);/,
    "render() must gate #draft-handoff on rows or captured customer details",
  );
  // The block's flex display would defeat the hidden attribute without the
  // explicit [hidden] guard — the same rule .saved-data needs. Tier-4 pair:
  // docs/evidence/finding-184-handoff-{fresh,draft}-390.png.
  assert.match(html, /<div id="draft-handoff" class="draft-handoff">/);
  assert.match(css, /\.draft-handoff\[hidden\] \{ display: none; \}/);
});

// Finding 189: replaceChildren destroys the focused control, so every row
// edit (Remove, noted Add/Remove, pack chip) drops keyboard focus to <body>
// (Tier-4 measured by Council 5: document.activeElement === BODY after a
// focused Remove click). The render paths must capture where focus lived and
// restore it to the successor row, chip, or the container itself.
test("row-level re-renders restore keyboard focus (finding 189)", async () => {
  const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
  const app = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
  for (const id of ["items", "request-actions", "customer-list"]) {
    const tag = html.match(new RegExp(`<(?:ul|div)[^>]*id="${id}"[^>]*>`))?.[0] ?? "";
    assert.ok(tag, `${id} exists`);
    assert.match(tag, /tabindex="-1"/, `${id} is a focus fallback target`);
  }
  assert.match(app, /focusInItems|focusItemsIndex/, "renderOrderItems captures item-list focus");
  assert.match(app, /focusInActions/, "renderOrderItems captures pack-chip focus");
  assert.match(app, /focusInList/, "the customer list render captures chip focus");
});

test("catalog-add pendings render a visible chip (finding 194)", async () => {
	const app = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
	assert.match(app, /pending\?\.kind === "catalog-add-pack"/);
	assert.match(app, /"Pack size needed"/);
});
