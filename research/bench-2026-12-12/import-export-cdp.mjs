// Tier-4 driven checks: (1) restock cross-tab residual (finding 26 — stale
// badge until the snapshot guard refuses the save), (2) T8 export->delete-all
// ->import round-trip through real button clicks and a real file download.
// Requires Chrome CDP on 9222 and the app on 39997. Exit 0 = all pass.
import { existsSync, readFileSync, readdirSync } from "node:fs";

const BASE = "http://localhost:9222";
const APP = "http://127.0.0.1:39997/";
const DL = "/private/var/folders/fc/xwynjqm94t39_jvz88fhcpfc0000gn/T/opencode/bkm-downloads";
let seq = 0;
const pending = new Map();
let failures = 0;
const check = (label, ok) => { console.log(`${ok ? "PASS" : "FAIL"} ${label}`); if (!ok) failures++; };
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
  await page.send("DOM.enable");
  await waitFor(page, `document.readyState === 'complete' && !!document.querySelector('#mode-customer')`, "ready");
  return page;
}
const badge = `(document.querySelector('#save-state')?.textContent || '').trim()`;
const qtyVal = `document.querySelector('.row-quantity')?.value`;
async function setQty(page, v) {
  await evalJs(page, `(() => { const i = document.querySelector('.row-quantity'); if (!i) return false; i.focus(); i.value = '${v}'; i.dispatchEvent(new Event('change', {bubbles: true})); return true; })()`);
}
async function saveFlow(page) {
  const review = await evalJs(page, `(() => { const b = document.querySelector('#review-readback'); return b && !b.hidden && !b.disabled; })()`);
  if (review) await evalJs(page, `document.querySelector('#review-readback').click()`);
  await sleep(200);
  await evalJs(page, `document.querySelector('#save').click()`);
}

const A = await openTab();
const B = await openTab();
for (const p of [A, B]) await evalJs(p, `localStorage.clear()`);

// --- Restock residual (26): A saves qty 6; B (clean) stays stale until its own save is refused.
await evalJs(A, `(() => { const t = document.querySelector('#transcript'); t.value = 'chai 100 gram ke 4 packet likho'; document.querySelector('#use').click(); return true; })()`);
await waitFor(A, `!!document.querySelector('.row-quantity')`, "A row from transcript");
await saveFlow(A);
check("A restock saved qty4", await waitFor(A, `${badge} === 'SAVED ON DEVICE'`, "A saved"));
await B.send("Page.reload");
await waitFor(B, `document.readyState === 'complete' && !!document.querySelector('.row-quantity')`, "B restock loaded");
await setQty(A, "6");
await saveFlow(A);
check("A restock saved qty6", await waitFor(A, `${badge} === 'SAVED ON DEVICE' && Number(${qtyVal}) === 6`, "A qty6"));
await sleep(1200);
check("residual: B badge stale-SAVED with old qty4", await evalJs(B, badge) === "SAVED ON DEVICE" && String(await evalJs(B, qtyVal)) === "4");
// B edits its stale draft and tries to save: guard must refuse, storage untouched.
await setQty(B, "9");
await saveFlow(B);
await sleep(800);
const bStatus = await evalJs(B, `(document.querySelector('#status')?.textContent || '')`);
const storedQty = JSON.parse(await evalJs(A, `localStorage.getItem('bol-ke-mangao-draft') || 'null'`))?.rows?.[0]?.quantity;
check("stale save refused by snapshot guard (storage still 6)", /could not save|changed in another tab/i.test(bStatus) && storedQty === 6);

// --- T8 round-trip: seed Anita via storage, reload, export by click, delete-all, import by file.
await A.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: DL }).catch(() => {});
await evalJs(A, `localStorage.setItem("bol-ke-mangao-customer-orders", JSON.stringify([{uid:"u-anita", id:"customer-draft", rows:[{id:"chai-100", name:"chai", pack:100, unit:"g", quantity:4}], name:"Anita", note:"kal"}]))`);
await A.send("Page.reload");
await waitFor(A, `document.readyState === 'complete' && !!document.querySelector('#mode-customer')`, "A reload");
await evalJs(A, `document.querySelector('#mode-customer').click()`);
await waitFor(A, `!!document.querySelector('.row-quantity')`, "Anita row");
await evalJs(A, `document.querySelector('#export-drafts').click()`);
let dlFile = null;
for (let i = 0; i < 40 && !dlFile; i++) {
  await sleep(250);
  try { dlFile = readdirSync(DL).find((f) => f.endsWith("saved-drafts.json")); } catch { /* dir may not exist yet */ }
}
check("export click downloads a saved-drafts file", !!dlFile);
const exported = dlFile ? JSON.parse(readFileSync(`${DL}/${dlFile}`, "utf8")) : null;
check("export contains Anita + restock qty6", exported?.customers?.[0]?.name === "Anita" && exported?.restock?.rows?.[0]?.quantity === 6);
// Delete all (customer mode armed confirm), then import the downloaded file back.
await evalJs(A, `document.querySelector('#delete-all').click()`);
await sleep(300);
await evalJs(A, `document.querySelector('#delete-all-yes').click()`);
await sleep(600);
const afterDelete = await evalJs(A, `localStorage.getItem("bol-ke-mangao-customer-orders")`);
check("delete-all cleared customer storage", afterDelete === null || afterDelete === "[]");
const doc = await A.send("DOM.getDocument", { depth: 4 });
const nodeRes = await A.send("DOM.querySelector", { nodeId: doc.root.nodeId, selector: "#import-drafts" });
await A.send("DOM.setFileInputFiles", { files: [`${DL}/${dlFile}`], nodeId: nodeRes.nodeId });
const restored = await waitFor(A, `(document.querySelector('#customer-list')?.textContent || '').includes('Anita')`, "Anita restored after import", 9000);
check("import restores Anita through the real file flow", restored);

A.close(); B.close();
console.log(failures ? `RESULT FAIL (${failures})` : "RESULT PASS (restock residual + T8 round-trip)");
process.exit(failures ? 1 : 0);
