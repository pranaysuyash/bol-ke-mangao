// Tier-4 driven checks for T33 noted rows (real Chrome over CDP, typed
// transcript path — no microphone). Requires Chrome CDP on 9222 and the app
// on 39997. Exit 0 = all pass.
// Covered: decline -> noted row renders distinct and uncounted; the status
// bar agreement; Roman-unmapped noted reply demotes (fallback counter
// unmapped increments); Devanagari-captured noted reply maps (unmapped
// stays flat); the note's Add affordance promotes through the add flow
// (note graduates, structured row lands); save -> reload persists both.
import { existsSync } from "node:fs";

const BASE = "http://localhost:9222";
const APP = "http://127.0.0.1:39997/";
let seq = 0;
const pending = new Map();
let failures = 0;
const check = (label, ok, extra) => { console.log(`${ok ? "PASS" : "FAIL"} ${label}${ok || extra === undefined ? "" : "  -> " + extra}`); if (!ok) failures++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function connect(wsUrl, onEvent) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const api = {
      send(method, params = {}) {
        return new Promise((res, rej) => {
          const id = ++seq;
          pending.set(id, { res, rej });
          ws.send(JSON.stringify({ id, method, params }));
        });
      },
      close() { ws.close(); },
    };
    ws.onopen = () => resolve(api);
    ws.onerror = (e) => reject(new Error(`ws ${e.message || ""}`));
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result);
      } else if (msg.method && onEvent) onEvent(api, msg);
    };
  });
}

async function evalJs(page, expr) {
  const r = await page.send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}
async function waitFor(page, expr, label, timeoutMs = 9000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try { if (await evalJs(page, expr)) return true; } catch { /* retry */ }
    await sleep(250);
  }
  console.log(`TIMEOUT ${label}`);
  return false;
}
async function openTab() {
  const res = await fetch(`${BASE}/json/new?${APP}`, { method: "PUT" });
  const target = await res.json();
  const page = await connect(target.webSocketDebuggerUrl, (api, msg) => {
    if (msg.method === "Page.javascriptDialogOpening")
      api.send("Page.handleJavaScriptDialog", { accept: true }).catch(() => {});
  });
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await waitFor(page, `document.readyState === 'complete' && !!document.querySelector('#mode-customer')`, "ready");
  return page;
}
async function speak(page, text) {
  // Wait out any in-flight spoken reply first: headless speechSynthesis never
  // fires onend, so a turn stays busy for the ~12s watchdog. #stop-reply is
  // visible exactly while a reply plays.
  await waitFor(page, `document.querySelector('#stop-reply').hidden`, "idle before turn", 16000);
  await evalJs(page, `(() => { const t = document.querySelector('#transcript'); t.value = ${JSON.stringify(text)}; document.querySelector('#use').click(); return true; })()`);
  await sleep(400);
}
const unmappedCount = `((window.__bolKeMangaoVoiceFallbacks && window.__bolKeMangaoVoiceFallbacks().unmapped) || 0)`;
const itemCount = `(document.querySelector('#item-count')?.textContent || '')`;
const statusBar = `(document.querySelector('#draft-status-text')?.textContent || '')`;
const notedRows = `Array.from(document.querySelectorAll('.item.noted')).map((li) => li.textContent)`;
const replyText = `(document.querySelector('#reply')?.textContent || '')`;

// Leftover tabs from a previous run share this origin's localStorage and can
// write back over a fresh clear — close every existing page target first.
const existing = await (await fetch(`${BASE}/json/list`)).json();
for (const t of existing) if (t.type === "page") await fetch(`${BASE}/json/close/${t.id}`).catch(() => {});
await sleep(500);
const A = await openTab();
// Clear AFTER the first load, then reload: the app reads storage during page
// init, so a post-load clear must be followed by a reload to take effect.
await evalJs(A, `localStorage.clear()`);
await A.send("Page.reload");
await waitFor(A, `document.readyState === 'complete' && !!document.querySelector('#transcript')`, "fresh load");
await evalJs(A, `localStorage.clear()`);
await A.send("Page.reload");
await waitFor(A, `document.readyState === 'complete' && !!document.querySelector('#transcript')`, "clean load");
await evalJs(A, `document.querySelector('#mode-customer').click()`);
await waitFor(A, `!!document.querySelector('#transcript') && document.querySelector('#item-count').textContent === "0 draft items"`, "clean customer mode");

// --- 1. Decline keeps the ask (Devanagari utterance — the common ASR case):
// noted row renders distinct and uncounted; with only Devanagari notes in the
// draft, the readback maps fully and the unmapped counter stays flat.
await speak(A, "हल्दी के 2 पैकेट");
check("offer asks Add kar dun?", await waitFor(A, `document.querySelector('#request-heading').textContent.includes("awaiting clarification")`, "offer", 16000));
await speak(A, "nahi");
await sleep(1200);
check("noted row renders with tag and name", await waitFor(A, `${notedRows}.some((t) => t.includes("Noted") && t.includes("हल्दी") && t.includes("2 packets"))`, "noted row"));
check("item count excludes the note", await evalJs(A, itemCount) === "0 draft items · 1 noted");
check("status bar agrees (one state lane)", (await evalJs(A, statusBar)).includes("0 items + 1 noted"));
check("badge says NOT SAVED", await evalJs(A, `(document.querySelector('#save-state')?.textContent || '').trim()`) === "NOT SAVED");
const beforeHeal = await evalJs(A, unmappedCount);
await speak(A, "list sunao");
await sleep(2500);
check("Devanagari note maps — unmapped counter flat across its readback", (await evalJs(A, unmappedCount)) === beforeHeal, `before=${beforeHeal} after=${await evalJs(A, unmappedCount)} notes=${(await evalJs(A, notedRows)).join(" | ")} reply=${await evalJs(A, replyText)}`);

// --- 2. Roman-unmapped noted reply demotes honestly (finding-74 rule).
const before = await evalJs(A, unmappedCount);
await speak(A, "besan ke 3 packet");
check("Roman offer reached", await waitFor(A, `document.querySelector('#request-heading').textContent.includes("awaiting clarification")`, "besan offer", 16000));
await speak(A, "nahi");
await sleep(1500);
check("Roman note renders", await evalJs(A, `${notedRows}.length`) === 2, `notes=${(await evalJs(A, notedRows)).join(" | ")}`);
const after = await evalJs(A, unmappedCount);
check("Roman-unmapped noted reply demotes (unmapped counter increments)", after > before);
await speak(A, "ghee ke 2 packet");
check("ghee offer reached", await waitFor(A, `document.querySelector('#request-heading').textContent.includes("awaiting clarification")`, "ghee offer", 16000));
await speak(A, "nahi");
await sleep(1200);
check("third note renders", await evalJs(A, `${notedRows}.length`) === 3, `notes=${(await evalJs(A, notedRows)).join(" | ")}`);

// --- 4. Promotion: the note's Add affordance graduates it through the flow
// (offer stage -> haan -> pack stage -> add -> retry; the note graduates).
await waitFor(A, `Array.from(document.querySelectorAll('.item.noted .row-add')).some((b) => b.getAttribute('aria-label').includes('हल्दी'))`, "haldi Add button");
await evalJs(A, `(() => { const b = Array.from(document.querySelectorAll('.item.noted .row-add')).find((b) => b.getAttribute('aria-label').includes('हल्दी')); b.click(); return true; })()`);
check("promote asks Add kar dun?", await waitFor(A, `document.querySelector('#reply').textContent.includes("Add kar dun?") || document.querySelector('#request-heading').textContent.includes("awaiting clarification")`, "promote ask", 16000));
await speak(A, "haan");
await speak(A, "500 gram");
check("structured haldi row lands", await waitFor(A, `Array.from(document.querySelectorAll('.item:not(.noted) strong')).some((s) => s.textContent.includes('हल्दी'))`, "haldi structured", 16000));
check("the promoted note graduated away", await evalJs(A, `${notedRows}.length`) === 2, `notes=${(await evalJs(A, notedRows)).join(" | ")}`);
check("count now 1 item + 2 noted", await evalJs(A, itemCount) === "1 draft item · 2 noted", `count=${await evalJs(A, itemCount)}`);

// --- 5. Save -> reload persists the note and the structured row.
await speak(A, "draft save karo");
await evalJs(A, `(() => { const b = document.querySelector('#review-readback'); return b && !b.hidden && !b.disabled ? (b.click(), true) : false; })()`);
await sleep(300);
await evalJs(A, `document.querySelector('#save').click()`);
check("saved with a note inside", await waitFor(A, `(document.querySelector('#save-state')?.textContent || '').trim() === 'SAVED ON DEVICE'`, "saved"));
const stored = JSON.parse(await evalJs(A, `localStorage.getItem('bol-ke-mangao-customer-orders')`));
check("storage carries noted rows and the promoted haldi row", stored?.[0]?.rows?.some((r) => r.kind === "noted" && r.name === "besan") === true && stored?.[0]?.rows?.some((r) => r.name === "हल्दी") === true, `rows=${JSON.stringify(stored?.[0]?.state?.rows)}`);
await A.send("Page.reload");
await waitFor(A, `document.readyState === 'complete' && !!document.querySelector('#transcript')`, "reload");
await evalJs(A, `document.querySelector('#mode-customer').click()`);
await waitFor(A, `${notedRows}.length === 2`, "notes after reload");
check("note survives reload", (await evalJs(A, `${notedRows}.join(" ")`)).includes("ghee"));
check("structured haldi row survives reload", await evalJs(A, `Array.from(document.querySelectorAll('.item:not(.noted) strong')).some((s) => s.textContent.includes('हल्दी'))`));

console.log(failures ? `\n${failures} FAILURES` : "\nALL PASS");
process.exit(failures ? 1 : 0);
