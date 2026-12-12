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
  // Finding 191: every storage-error element announces itself. Storage
  // failure is the announcement-critical class; customer mode must not be
  // the silent one while its restock twin carries role="alert".
  for (const id of ["restock-storage-error", "customer-storage-error", "storage-coordination-warning"]) {
    const tag = html.match(new RegExp(`<p id="${id}"[^>]*>`))?.[0] ?? "";
    assert.match(tag, /role="alert"/, `${id} must carry role="alert"`);
  }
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
  for (const id of ["mic-help", "mic-device", "mic-level", "mic-level-hint", "voice-detail"])
    assert.ok(help.includes(`id="${id}"`), `${id} must stay reachable in the help disclosure`);
  // Finding 112: which engine receives audio is a consent fact, so the
  // provider line sits in the open card before the disclosure, not inside it.
  assert.ok(card.indexOf('id="speech-provider"') > -1 && card.indexOf('id="speech-provider"') < card.indexOf("<details"), "the provider line must be visible before recording, outside the help disclosure");
  assert.ok(!help.includes('id="speech-provider"'), "the provider line must not be buried in the disclosure");
  assert.ok(card.includes('id="retry-speech"'), "the retry button stays in the card");
  // Finding 183 (Council-1 cross-exam split, finding 183): one short consent
  // line in the card, the full policy sentence inside the help disclosure.
  // The full paragraph used to live in the card and drove the +65 px drift.
  assert.ok(card.includes('class="privacy-note"'), "the short privacy line stays in the card");
  const outsideHelp = card.replace(help, "");
  assert.ok(outsideHelp.includes("Reply text goes to the local speech service"), "the card line is the short consent sentence");
  assert.doesNotMatch(outsideHelp, /including item names and quantities/, "the full policy text must not sit in the card outside the disclosure");
  assert.ok(help.includes("including item names and quantities"), "the full policy text stays reachable in the help disclosure");
  // A retired second status channel must not return in the page or the script.
  assert.doesNotMatch(card, /voice-output/);
  assert.doesNotMatch(app, /voice-output/);
});

test("a spoken reply has one stop control that resolves it as not played", async () => {
  const [html, app] = await Promise.all([read("public/index.html"), read("public/app.js")]);
  // Finding 44: the control sits with the reply, not in another card.
  const replyAt = html.indexOf('class="heard-reply"');
  const orderAt = html.indexOf('<section class="order', replyAt);
  const block = html.slice(replyAt, orderAt > 0 ? orderAt : undefined);
  assert.match(block, /<button id="stop-reply"[^>]*hidden/, "the control starts hidden");
  assert.match(app, /speaking = true/, "the control follows playback, not the whole turn");
  assert.match(app, /\$\("stop-reply"\)\.hidden = !speaking/, "the control hides when no reply plays");
  assert.match(app, /const done = \(played = false, stopped = false\)/, "one finish path carries the stop");
  assert.match(app, /stopSpeaking = \(\) => done\(false, true\)/, "a stop is a reply that was not played");
});

test("the cross-tab listener goes through the tested plan and never reads (null, null)", async () => {
  const app = await read("public/app.js");
  assert.match(app, /storageRefreshPlan\(/, "the listener must use the pure decision from copy-sync.js");
  assert.match(app, /readCustomerStorage\(localStorage, keys\)/, "a rebuild must re-read storage through the canonical path");
  assert.doesNotMatch(app, /readCustomerOrders\(null,\s*null\)/, "the harmful 97 handler read (null, null) and always got []");
  assert.doesNotMatch(app, /storedSnapshot = null;\s*\n\s*storedCustomers = readCustomerOrders/, "the snapshot baseline must never be nulled by a storage event");
});

test("the owner hand-off controls exist and send nothing by themselves", async () => {
  const [html, app] = await Promise.all([read("public/index.html"), read("public/app.js")]);
  for (const id of ["copy-draft", "export-drafts", "import-drafts-btn", "import-drafts", "handoff-status"])
    assert.ok(html.includes(`id="${id}"`), `${id} must exist in the page`);
  assert.match(app, /parseSavedDraftExport\(/, "import must validate through parseSavedDraftExport before any write");
  assert.match(html, /Copy and download send nothing/, "the hand-off must state the no-send boundary where the controls are");
});

test("import is guarded, busy-held, and rolls back instead of claiming a clean refusal", async () => {
  const app = await read("public/app.js");
  const start = app.indexOf("async function importSavedDrafts");
  const body = app.slice(start, app.indexOf("\nfunction selectCustomer", start));
  assert.match(body, /hasUnsavedWork\(drafts\.restock\.state, customers\)/, "import must refuse over unsaved work");
  assert.match(body, /busy = true;/, "import must hold busy across its awaits");
  // Finding 135: the write-and-rollback sequence moved into the testable
  // applySavedDraftImport — the app delegates, the snapshots-and-rollback
  // behavior is asserted behaviorally in tests/customer-orders.test.js.
  assert.match(body, /applySavedDraftImport\(localStorage, keys, parsed/, "import must delegate to the extracted atomic sequence");
  assert.match(body, /could not be fully rolled back/, "a failed rollback must be reported honestly");
  assert.doesNotMatch(body, /Nothing was overwritten\."\)\;\s*\n\s*return;\s*\n\s*\}\s*\n\s*busy = false;\s*\n\s*clearUndo/, "the old false clean-refusal path must not return");
});

test("the reply watchdog separates synthesis wait from playback, guarded by finished", async () => {
  const app = await read("public/app.js");
  assert.match(app, /armFetchTimer/, "the fetch wait needs its own timer phase");
  assert.match(app, /if \(finished \|\| fallbackStarted\) return;\s*\n\s*armTimer\(watchdogMs/, "re-arming after Stop or fallback must be a no-op");
  assert.match(app, /AbortSignal\.timeout\(30000\)/, "the speak fetch must outlast the server upstream timeout");
});

test("export refuses under storage error instead of downloading an empty file", async () => {
  const app = await read("public/app.js");
  const start = app.indexOf("function exportSavedDrafts");
  const body = app.slice(start, app.indexOf("\nasync function importSavedDrafts", start));
  // Finding 133 superseded the flag guard: export fresh-reads storage and
  // refuses (catch) when that read fails, instead of downloading a stale view.
  assert.match(body, /nothing was downloaded/, "export must refuse honestly when storage is unreadable");
  assert.match(body, /readCustomerOrders\(localStorage\.getItem/, "export must read stored bytes, not in-memory state");
});

test("playback start tolerates engines whose play() returns undefined, and fallback owns its timer", async () => {
  const app = await read("public/app.js");
  assert.match(app, /const playResult = audio\.play\(\);/, "play() result must be captured before use");
  assert.match(app, /typeof playResult\.then === "function"/, "engines returning undefined must arm the watchdog directly");
  const fallbackBody = app.slice(app.indexOf("const fallback ="), app.indexOf("const watchdogMs"));
  assert.match(fallbackBody, /armTimer\(watchdogMs/, "fallback speech must arm its own playback timer");
});

test("hands-free navigation is wired into handle() before the engine", async () => {
  const app = await read("public/app.js");
  assert.match(app, /voiceNavigation\(text\)/, "handle() must classify navigation phrases");
  assert.match(app, /nav === "stop-reply" && stopSpeaking/, "voice stop must reach the reply stop control");
  assert.match(app, /switchMode\(nav\)/, "voice mode phrases must use the same switchMode as the buttons");
  assert.match(app, /state\.pending && \(nav === "customer"/,
    "finding 130: mode-switch nav must be dropped while a clarification is pending");
});


test("finding 190: pack chips carry item-named accessible labels", async () => {
  const app = await read("public/app.js");
  assert.match(app, /aria-label.*Choose \$\{packSize\(choice\)\} pack for \$\{choices\[0\]\.name\}/,
    "choose-pack buttons must name the item for screen readers");
  assert.match(app, /aria-label.*Choose \$\{packSize\(choice\)\} pack for \$\{current\.name\}/,
    "the multi queue's pack buttons must name the item too");
});
test("provider line refreshes at each record attempt (finding 132)", async () => {
  const app = await read("public/app.js");
  const start = app.indexOf("async function startRecording()");
  const body = app.slice(start, app.indexOf("\nasync function", start + 10));
  assert.match(body, /refreshSpeechProvider\(\)/, "a recreation must not leave a stale consent line");
});

test("export fresh-reads storage instead of the in-memory view (finding 133)", async () => {
  const app = await read("public/app.js");
  const start = app.indexOf("function exportSavedDrafts()");
  const body = app.slice(start, app.indexOf("\nasync function importSavedDrafts", start));
  assert.match(body, /localStorage\.getItem\(keys\.customer\)/, "export must read the stored bytes");
});

test("undo recomputes the saved flag from the device copy (finding 134)", async () => {
  const app = await read("public/app.js");
  const start = app.indexOf("async function undoCustomerDeletion()");
  const body = app.slice(start, app.indexOf("\nfunction openStorageReset", start));
  assert.match(body, /recordMatches\(/, "restored badge must compare against the copy just written");
});

test("transcribe client abort outlasts the worst server window (finding 136)", async () => {
  const app = await read("public/app.js");
  assert.match(app, /AbortSignal\.timeout\(80000\)/, "65s client abort can burn a reserved call the server would have answered");
});
