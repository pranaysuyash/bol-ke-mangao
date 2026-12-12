// Tier-4 browser verification for T26 phase 1b multi-queue: drives the
// real app over CDP (Chrome debug on 9222, app server on 39997) through
// the transcript box: "do packet chini aur teen packet chai" -> pack
// question for chai with chini staged on screen -> click "500 g" ->
// both rows in the draft. Never clicks Save. Exit 0 = all assertions pass.

import { writeFileSync } from "node:fs";

const BASE = "http://localhost:9222";
const APP = "http://127.0.0.1:39997/";

const created = await fetch(`${BASE}/json/new?about:blank`, { method: "PUT" }).then((r) => r.json());
const targetId = created.id;
let seq = 0;
const pending = new Map();
const exceptions = [];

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
			if (msg.method === "Runtime.exceptionThrown")
				exceptions.push(msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text);
			if (msg.id && pending.has(msg.id)) {
				const { res, rej } = pending.get(msg.id);
				pending.delete(msg.id);
				if (msg.error) rej(new Error(JSON.stringify(msg.error)));
				else res(msg.result);
			}
		};
	});
}

const page = await connect(created.webSocketDebuggerUrl);
const evalJs = async (expr) => {
	const r = await page.send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
	if (r.exceptionDetails) throw new Error(`eval failed: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
	return r.result.value;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const texts = (sel) => evalJs(`[...document.querySelectorAll(${JSON.stringify(sel)})].map(e=>e.innerText.trim())`);

let failures = 0;
const check = (label, ok, extra = "") => {
	console.log(`${ok ? "PASS" : "FAIL"} ${label}${extra ? " — " + extra : ""}`);
	if (!ok) failures++;
};

try {
	await page.send("Page.enable");
	await page.send("Runtime.enable");
	await page.send("Page.navigate", { url: APP });
	await sleep(2000);
	await evalJs(`document.querySelector('#spoken-replies').checked = false; 'ok'`);

	await evalJs(`
		document.querySelector('#transcript').value = 'do packet chini aur teen packet chai';
		document.querySelector('#use').click();
		'clicked'`);
	await sleep(700);
	const reply1 = await evalJs(`document.querySelector('#reply').innerText`);
	const heading1 = await evalJs(`document.querySelector('#request-heading').innerText`);
	const requestLines = await texts("#request-list li");
	const buttons = await texts("#request-actions button");
	const draftLines1 = await texts("#items li");
	check("reply asks for chai pack", /Pehle chai/.test(reply1), reply1.replace(/\s+/g, " ").slice(0, 120));
	check("heading counts one awaiting clarification", /^1 item awaiting/.test(heading1), heading1);
	check("chini staged on screen", requestLines.some((t) => /chini/i.test(t) && /1 kg|1000/.test(t)), requestLines.join(" | "));
	check("chai awaiting choice on screen", requestLines.some((t) => /chai/i.test(t)), requestLines.join(" | "));
	check("pack buttons offered", buttons.some((b) => b.includes("500")), buttons.join(","));
	check("draft rows still empty mid-queue", draftLines1.length === 0, draftLines1.join("|"));

	await evalJs(`[...document.querySelectorAll('#request-actions button')].find(b=>b.innerText.includes('500'))?.click(); 'ok'`);
	await sleep(700);
	const reply2 = await evalJs(`document.querySelector('#reply').innerText`);
	const draftLines2 = await texts("#items li");
	const shot = await page.send("Page.captureScreenshot", { format: "png" });
	writeFileSync(new URL("./t26-queue-after.png", import.meta.url), Buffer.from(shot.data, "base64"));
	check("both rows in draft after answer", draftLines2.some((t) => /chini/i.test(t)) && draftLines2.some((t) => /chai/i.test(t)), draftLines2.join(" | "));
	check("readback names both items", /chini/.test(reply2) && /chai/.test(reply2), reply2.replace(/\s+/g, " ").slice(0, 140));
	check("no page exceptions", exceptions.length === 0, exceptions.join(" ;; "));
} finally {
	page.close();
	await fetch(`${BASE}/json/close/${targetId}`).catch(() => {});
}
process.exit(failures ? 1 : 0);
