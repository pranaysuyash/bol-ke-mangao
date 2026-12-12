// Two-tab runtime verification for finding 97 (Option A), driven over CDP
// against the real app server. Requires Chrome remote debugging on 9222 and
// the app on 39997. Run: node research/bench-2026-12-12/two-tab-cdp.mjs
// Exit 0 = both paths verified; prints one line per assertion.

const BASE = "http://localhost:9222";
const APP = "http://127.0.0.1:39997/";
let seq = 0;
const pending = new Map();

function connect(wsUrl) {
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
    ws.onerror = (e) => reject(new Error(`ws error ${e.message || ""}`));
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(JSON.stringify(msg.error)));
        else res(msg.result);
      }
    };
  });
}

async function evalJs(page, expr) {
  const r = await page.send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(`eval failed: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
  return r.result.value;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(page, expr, label, timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try { if (await evalJs(page, expr)) return true; } catch { /* retry */ }
    await sleep(250);
  }
  console.log(`FAIL timeout waiting: ${label}`);
  return false;
}

async function openTab() {
  const res = await fetch(`${BASE}/json/new?${APP}`, { method: "PUT" });
  const target = await res.json();
  const page = await connect(target.webSocketDebuggerUrl);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await waitFor(page, `document.readyState === 'complete' && !!document.querySelector('#mode-customer')`, "page ready");
  return page;
}

const badge = `(document.querySelector('#save-state')?.textContent || '').trim()`;
const qtyInput = `document.querySelector('.row-quantity')`;
const statusText = `(document.querySelector('#status')?.textContent || '').trim()`;

async function setQuantity(page, value) {
  await evalJs(page, `(() => { const i = ${qtyInput}; if (!i) return false; i.focus(); i.value = '${value}'; i.dispatchEvent(new Event('change', {bubbles: true})); return true; })()`);
}

async function saveFlow(page) {
  await waitFor(page, `!!${qtyInput}`, "quantity input");
  const reviewVisible = await evalJs(page, `(() => { const b = document.querySelector('#review-readback'); return b && !b.hidden && !b.disabled; })()`);
  if (reviewVisible) await evalJs(page, `document.querySelector('#review-readback').click()`);
  await evalJs(page, `document.querySelector('#save').click()`);
}

let failures = 0;
function check(label, ok) {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}`);
  if (!ok) failures++;
}

const A = await openTab();
const B = await openTab();

// Seed one saved customer order on the shared origin, then reload both tabs.
await evalJs(A, `localStorage.setItem("bol-ke-mangao-customer-orders", JSON.stringify([{uid:"u-anita", id:"customer-draft", rows:[{id:"chai-100", name:"chai", pack:100, unit:"g", quantity:4}], name:"Anita", note:""}]))`);
for (const p of [A, B]) {
  await p.send("Page.reload");
  await waitFor(p, `document.readyState === 'complete' && !!document.querySelector('#mode-customer')`, "reload ready");
  await evalJs(p, `document.querySelector('#mode-customer').click()`);
  await waitFor(p, `!!${qtyInput}`, "customer row loaded");
}
check("seed: both tabs SAVED with qty 4", await evalJs(A, badge) === "SAVED ON DEVICE" && await evalJs(B, badge) === "SAVED ON DEVICE");

// Phase 1 (clean rebuild): A edits 4 -> 6 and saves; idle B must adopt.
await setQuantity(A, "6");
await saveFlow(A);
check("A saved after edit", await waitFor(A, `${badge} === 'SAVED ON DEVICE'`, "A badge saved"));
const rebuilt = await waitFor(B, `${badge} === 'SAVED ON DEVICE' && Number(document.querySelector('.row-quantity')?.value) === 6`, "B adopts qty 6");
check("clean tab rebuilds copy + row from storage event", rebuilt);

// Phase 2 (dirty notify): B edits unsaved 9; A saves 7; B must preserve + notify.
await setQuantity(B, "9");
await sleep(400);
check("B dirty edit is unsaved", await evalJs(B, badge) === "NOT SAVED");
await setQuantity(A, "7");
await saveFlow(A);
check("A saved qty 7", await waitFor(A, `${badge} === 'SAVED ON DEVICE'`, "A badge saved 7"));
await sleep(1500);
const bQty = await evalJs(B, `document.querySelector('.row-quantity')?.value`);
const bStatus = await evalJs(B, statusText);
check("dirty tab preserves its unsaved 9", String(bQty) === "9");
check("dirty tab gets the honest changed-elsewhere line", /changed in another tab/i.test(bStatus));

A.close(); B.close();
console.log(failures ? `RESULT FAIL (${failures})` : "RESULT PASS (two-tab Option A both paths)");
process.exit(failures ? 1 : 0);
