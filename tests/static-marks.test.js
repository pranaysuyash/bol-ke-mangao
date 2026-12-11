import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (name) => readFile(new URL(`../${name}`, import.meta.url), "utf8");
const devanagari = /[\u0900-\u097F]+/gu;
const voidElements = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta",
  "param", "source", "track", "wbr",
]);

// Walks the file without a DOM. A Devanagari run is covered when the nearest
// enclosing `lang` attribute is a Hindi mark. The English document language
// does not cover it, because a reader would then use the English voice.
function unmarkedDevanagari(html) {
  const problems = [];
  const stack = [];
  const marked = () => {
    const nearest = stack.filter((element) => element.lang).at(-1);
    return Boolean(nearest && /^hi(?:-latn)?$/i.test(nearest.lang));
  };
  for (const token of html.match(/<!--[\s\S]*?-->|<[^>]*>|[^<]+/g) || []) {
    if (token.startsWith("<!--")) continue;
    const closing = token.match(/^<\/([a-zA-Z0-9-]+)/);
    if (closing) {
      const name = closing[1].toLowerCase();
      const index = stack.map((element) => element.tag).lastIndexOf(name);
      if (index >= 0) stack.length = index;
      continue;
    }
    const opening = token.match(/^<([a-zA-Z0-9-]+)([^>]*)>$/);
    if (opening) {
      const tag = opening[1].toLowerCase();
      const attributes = opening[2];
      const lang = attributes.match(/\slang\s*=\s*"([^"]*)"/i)?.[1] ?? null;
      if (devanagari.test(attributes) && !(lang || marked()))
        problems.push(`attribute text in <${tag}>${attributes.slice(0, 60)}`);
      devanagari.lastIndex = 0;
      if (!voidElements.has(tag) && !attributes.trim().endsWith("/"))
        stack.push({tag, lang});
      continue;
    }
    if (devanagari.test(token) && !marked())
      problems.push(`text "${token.trim().slice(0, 60)}"`);
    devanagari.lastIndex = 0;
  }
  return problems;
}

test("every Devanagari string in the page carries a language mark", async () => {
  const html = await read("public/index.html");
  assert.deepEqual(unmarkedDevanagari(html), []);
});

test("the page keeps its document language English", async () => {
  const html = await read("public/index.html");
  assert.match(html, /<html\b[^>]*\slang="en"/);
});

test("every element id that app.js reads exists in the page", async () => {
  const [app, html] = await Promise.all([read("public/app.js"), read("public/index.html")]);
  const used = new Set([...app.matchAll(/\$\(\s*"([^"]+)"\s*\)/g)].map((match) => match[1]));
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
  assert.deepEqual([...used].filter((id) => !ids.has(id)), []);
  // Renaming a control without its handler leaves the delete and undo path dead.
  assert.ok(used.has("delete-customer") && used.has("undo-delete"));
});

test("the delete-all confirmation keeps its dialog contract", async () => {
  const [html, app] = await Promise.all([read("public/index.html"), read("public/app.js")]);
  const dialog = html.match(/<div id="delete-all-confirm"[^>]*>/)?.[0] ?? "";
  assert.match(dialog, /role="alertdialog"/);
  assert.match(dialog, /aria-modal="true"/);
  const label = dialog.match(/aria-labelledby="([^"]+)"/)?.[1];
  assert.ok(label && html.includes(`id="${label}"`), "aria-labelledby must name an element in the page");
  // The dialog is modal for the keyboard: Tab stays inside it while it is open.
  assert.match(app, /delete-all-confirm"\)\.querySelectorAll\("button:not\(:disabled\)"\)/);
});

test("app.js never builds a draft id with a direct crypto.randomUUID call", async () => {
  const app = await read("public/app.js");
  assert.doesNotMatch(app, /crypto\s*\.\s*randomUUID\s*\(/);
  assert.match(app, /createUid/);
});

test("a storage error names the one path that clears it", async () => {
  const [html, app] = await Promise.all([read("public/index.html"), read("public/app.js")]);
  for (const id of ["restock-storage-error", "customer-storage-error"])
    assert.match(html, new RegExp(`id="${id}"[^>]*>[^<]*Delete saved data`));
  // The recovery button arms the existing confirm. It must not clear storage
  // itself, because a second destructive path would be a second rule.
  const helper = app.match(/function openStorageReset\(\)[\s\S]*?\n}/)?.[0] ?? "";
  assert.match(helper, /armDeleteAll\(true\)/);
  assert.doesNotMatch(helper, /clearCustomerStorage|clearRestock/);
});

test("the recovery text can be copied without a secure origin", async () => {
  const [html, app] = await Promise.all([read("public/index.html"), read("public/app.js")]);
  assert.match(html, /<button id="copy-recovery"/);
  assert.match(app, /navigator\.clipboard\?\.writeText/);
  // A plain-HTTP LAN address has no clipboard API, so the fallback must stay.
  assert.match(app, /execCommand\?\.\(\s*["']copy["']/);
});

test("both data-reset controls sit in one saved-data block after the save button", async () => {
  const [html, app] = await Promise.all([read("public/index.html"), read("public/app.js")]);
  const saveAt = html.indexOf('id="save"');
  const blockAt = html.indexOf('id="saved-data"');
  assert.ok(saveAt > 0 && blockAt > saveAt, "the reset block follows the save action");
  const block = html.slice(blockAt, html.indexOf("</section>", blockAt));
  // Finding 88: a reset control sat above the line items and read as an action
  // on the draft. Both reset paths now live in one block below the draft.
  for (const id of ["delete-all", "storage-reset"])
    assert.ok(block.includes(`id="${id}"`), `${id} belongs in the saved-data block`);
  // The block, not a parent panel, decides when a reset is visible.
  assert.match(app, /\$\("saved-data"\)\.hidden = !\(customer \|\| storageError \|\| restockStorageError\)/);
  // One reset path per mode: the full delete belongs to the customer list, the
  // storage escape belongs to an error.
  assert.match(app, /\$\("delete-all"\)\.hidden = !customer/);
});

test("the delete-all trigger announces a dialog, not a disclosure", async () => {
  const html = await read("public/index.html");
  const trigger = html.match(/<button id="delete-all"[^>]*>/)?.[0] ?? "";
  assert.match(trigger, /aria-haspopup="dialog"/);
  assert.match(trigger, /aria-controls="delete-all-confirm"/);
});

test("the item list keeps its remove path and the provider line is quiet", async () => {
  const app = await read("public/app.js");
  // A misheard row is fixed on screen; a later refactor must not drop the path.
  assert.match(app, /removeRow/);
  assert.match(app, /row-remove/);
  assert.match(app, /setRowQuantity/);
  assert.match(app, /row-quantity/);
  // The provider facts are reference text. Every write must go through the
  // change check, so a retry loop cannot rewrite the same paragraph four times.
  assert.doesNotMatch(app, /\$\s*\(\s*"speech-provider"\s*\)\s*\.\s*textContent\s*=/);
  assert.match(app, /setProviderMessage/);
});

test("the record card has one visible status line and no second channel", async () => {
  const [html, app] = await Promise.all([read("public/index.html"), read("public/app.js")]);
  // The card now runs to the end of its section, because the example and the
  // transcript field moved inside the help disclosure on 11 December 2026.
  const micStart = html.indexOf('<div class="microphone">');
  const card = html.slice(micStart, html.indexOf('</section>', micStart));
  assert.ok(card.length > 0, "the microphone card must be found");
  // Finding 89: five messages competed for the same attention. One state line
  // stays live; every other sentence is reference text behind one disclosure.
  const live = [...card.matchAll(/role="status"|aria-live="[^"]*"/g)].map((match) => match[0]);
  assert.deepEqual(live, ['role="status"'], `the card must carry one state line, found ${live.join(", ")}`);
  assert.match(card, /<p class="status" id="status" role="status">/);
  const help = card.match(/<details class="voice-help"[^>]*>[\s\S]*?<\/details>/)?.[0] ?? "";
  for (const id of ["mic-help", "mic-device", "mic-level", "mic-level-hint", "speech-provider", "voice-detail"])
    assert.ok(help.includes(`id="${id}"`), `${id} must stay reachable in the help disclosure`);
  assert.ok(card.includes('id="retry-speech"'), "the retry button stays in the card");
  assert.ok(card.includes('class="privacy-note"'), "the privacy sentence stays in the card");
  // A retired second status channel must not return in the page or the script.
  assert.doesNotMatch(card, /voice-output/);
  assert.doesNotMatch(app, /voice-output/);
});
