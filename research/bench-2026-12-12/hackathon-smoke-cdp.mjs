// Hackathon-eve smoke (12 Dec 2026): fresh server on PORT 40041 with
// OPENAI_API_KEY empty and no local ASR container dependency — the
// typed-transcript path must still carry the full demo flow:
// order sentence -> two rows -> clarify -> answer -> review -> save.
// Chrome CDP on 9222. Exit 0 = all pass.

const BASE = "http://localhost:9222";
const APP = "http://127.0.0.1:40041/";
const created = await fetch(`${BASE}/json/new?about:blank`, { method: "PUT" }).then((r) => r.json());
const targetId = created.id;
let seq = 0; const pending = new Map(); const exceptions = [];
function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const api = { send(m, p = {}) { return new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method: m, params: p })); }); }, close() { ws.close(); } };
    ws.onopen = () => resolve(api); ws.onerror = (e) => reject(new Error(String(e.message || e)));
    ws.onmessage = (ev) => { const msg = JSON.parse(ev.data);
      if (msg.method === "Runtime.exceptionThrown") exceptions.push(msg.params.exceptionDetails?.exception?.description || "exception");
      if (msg.id && pending.has(msg.id)) { const { res, rej } = pending.get(msg.id); pending.delete(msg.id); msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result); } };
  });
}
const page = await connect(created.webSocketDebuggerUrl);
const evalJs = async (expr) => { const r = await page.send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(`eval: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`); return r.result.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const texts = (sel) => evalJs(`[...document.querySelectorAll(${JSON.stringify(sel)})].map(e=>e.innerText.trim())`);
const say = async (t) => { await evalJs(`document.querySelector('#transcript').value = ${JSON.stringify(t)}; document.querySelector('#use').click(); 'ok'`); await sleep(600); };
let failures = 0;
const check = (label, ok, extra = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${label}${extra ? " — " + extra : ""}`); if (!ok) failures++; };
try {
  await page.send("Page.enable"); await page.send("Runtime.enable");
  await page.send("Page.navigate", { url: APP }); await sleep(2000);
  await evalJs(`document.querySelector('#spoken-replies').checked = false; 'ok'`);
  const provider = await evalJs(`document.querySelector('#speech-provider').innerText`);
  check("page loads, provider line honest without keys", provider.length > 0, provider.replace(/\s+/g, " ").slice(0, 110));
  await say("Chai ke sau gram wale chaar packet aur paanch sau gram wale do packet likho");
  let lines = await texts("#items li");
  check("demo sentence -> two rows via typed path", lines.some((t) => /chai/i.test(t)) && lines.length >= 2, lines.join(" | ").slice(0, 120));
  await say("Chai teen kar do");
  const reply = await evalJs(`document.querySelector('#reply').innerText`);
  check("clarify asks pack", /gram wale/.test(reply), reply.replace(/\s+/g, " ").slice(0, 100));
  await say("Sau gram wale");
  await sleep(300);
  await evalJs(`document.querySelector('#review-readback')?.click(); 'ok'`); await sleep(300);
  await say("Draft save karo");
  const status = await evalJs(`document.querySelector('#draft-status-text').innerText`);
  check("save succeeds after review", /Saved on this device/.test(status), status);
  check("no page exceptions", exceptions.length === 0, exceptions.join(" ;; "));
} finally { page.close(); await fetch(`${BASE}/json/close/${targetId}`).catch(() => {}); }
process.exit(failures ? 1 : 0);
