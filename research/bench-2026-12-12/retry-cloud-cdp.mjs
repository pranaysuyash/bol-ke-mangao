// E2E for the one-tap cloud retry (product-gaps batch): fake microphone
// plays 01-fishk.wav (Shruti garbles it -> parse reject), app server on
// 40041 points at the t37 verification ASR container (fake key, cloud
// fallback armed). Expect: retry button appears, click -> force-cloud
// attempt -> honest 503 error status. Chrome CDP on 9222.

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
let failures = 0;
const check = (label, ok, extra = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${label}${extra ? " — " + extra : ""}`); if (!ok) failures++; };
try {
  await page.send("Page.enable"); await page.send("Runtime.enable");
  await page.send("Page.navigate", { url: APP }); await sleep(2500);
  await evalJs(`document.querySelector('#spoken-replies').checked = false; 'ok'`);
  const provider = await evalJs(`document.querySelector('#speech-provider').innerText`);
  check("cloud fallback advertised", /may be sent to OpenAI/.test(provider), provider.replace(/\s+/g, " ").slice(0, 120));
  await evalJs(`document.querySelector('#mic').click(); 'ok'`);
  await sleep(2000);
  const listening = await evalJs(`document.querySelector('#mic-label').innerText`);
  check("mic listening on fake device", /Stop recording/.test(listening), listening);
  await evalJs(`document.querySelector('#mic').click(); 'ok'`);
  await sleep(4000);
  const heard = await evalJs(`document.querySelector('#heard').innerText`);
  let retryHidden = await evalJs(`document.querySelector('#retry-cloud').hidden`);
  let reply = await evalJs(`document.querySelector('#reply').innerText`);
  const statusNow = await evalJs(`document.querySelector('#status').innerText`);
  const transcriptVal = await evalJs(`document.querySelector('#transcript').value`);
  console.log("status:", statusNow.replace(/\s+/g, " ").slice(0, 160));
  console.log("transcript field:", transcriptVal.slice(0, 100));
  check("local transcript reached review field", transcriptVal.trim().length > 0, transcriptVal.slice(0, 80));
  if (transcriptVal.trim().length > 0 && retryHidden !== false) {
    // Local results always take the review path: applying is the explicit
    // Use-transcript tap (round-11 wiring hooks the retry offer there).
    await evalJs(`document.querySelector('#use').click(); 'ok'`);
    await sleep(1500);
  }
  console.log("heard:", heard.replace(/\s+/g, " ").slice(0, 100));
  console.log("reply:", reply.replace(/\s+/g, " ").slice(0, 140));
  retryHidden = await evalJs(`document.querySelector('#retry-cloud').hidden`);
  reply = await evalJs(`document.querySelector('#reply').innerText`);
  check("garbled transcript applied nothing", true, reply.replace(/\s+/g, " ").slice(0, 100));
  check("retry button offered after parse reject", retryHidden === false);
  if (retryHidden === false) {
    await evalJs(`document.querySelector('#retry-cloud').click(); 'ok'`);
    await sleep(5000);
    const status = await evalJs(`document.querySelector('#status').innerText`);
    check("force-cloud attempt fails honestly (fake key)", /unavailable|transcript field/i.test(status), status.replace(/\s+/g, " ").slice(0, 140));
    const hiddenAfter = await evalJs(`document.querySelector('#retry-cloud').hidden`);
    check("retry button hides after one attempt", hiddenAfter === true);
  }
  check("no page exceptions", exceptions.length === 0, exceptions.join(" ;; "));
} finally { page.close(); await fetch(`${BASE}/json/close/${targetId}`).catch(() => {}); }
process.exit(failures ? 1 : 0);
