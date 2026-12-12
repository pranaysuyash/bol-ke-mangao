// Minimal dependency-free Chrome DevTools protocol harness for the manual
// browser fixtures. Launches the installed Chrome headless against an
// isolated profile, opens one page at a mobile viewport, and exposes small
// evaluate/click/type/screenshot helpers. Node >= 22 (global WebSocket).
//
// Usage:
//   import { openPage } from "./cdp-lib.mjs";
//   const page = await openPage({ url, width, height, dpr });
//   await page.evaluate(() => document.title);
//   await page.click("#use");
//   await page.screenshot("out.png", "/full/path.png");
//   await page.close();

import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function findPageTarget(port, tries = 40) {
	for (let i = 0; i < tries; i++) {
		try {
			const list = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json());
			const target = list.find((t) => t.type === "page");
			if (target) return target;
		} catch { /* chrome not listening yet */ }
		await sleep(250);
	}
	throw new Error("Chrome DevTools endpoint never appeared");
}

// Launch one headless Chrome and return a handle that can open several
// tabs sharing the same profile (same origin -> shared localStorage), for
// the two-tab scenarios.
export async function launchBrowser() {
	const profile = mkdtempSync(join(tmpdir(), "bkm-browser-"));
	const chrome = spawn(CHROME, [
		"--headless=new",
		"--remote-debugging-port=0",
		"--user-data-dir=" + profile,
		"--no-first-run",
		"--no-default-browser-check",
		"--disable-gpu",
		"about:blank",
	], { stdio: ["ignore", "ignore", "pipe"] });

	const wsPort = await new Promise((resolve, reject) => {
		let buffer = "";
		chrome.stderr.on("data", (chunk) => {
			buffer += chunk;
			const match = buffer.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\/[\w-]+/);
			if (match) resolve(Number(match[1]));
		});
		chrome.on("exit", () => reject(new Error("Chrome exited before DevTools was ready: " + buffer.slice(0, 400))));
		setTimeout(() => reject(new Error("Chrome never reported a DevTools port")), 15000);
	});

	const list = await (async () => {
		for (let i = 0; i < 40; i++) {
			try {
				const l = await fetch(`http://127.0.0.1:${wsPort}/json/list`).then((r) => r.json());
				if (Array.isArray(l) && l.length) return l;
			} catch { /* not listening yet */ }
			await sleep(250);
		}
		throw new Error("Chrome DevTools endpoint never appeared");
	})();
	const bootstrap = list.find((t) => t.type === "page");
	const bws = new WebSocket(bootstrap.webSocketDebuggerUrl);
	await new Promise((resolve, reject) => {
		bws.onopen = resolve;
		bws.onerror = () => reject(new Error("browser websocket failed"));
	});
	let bseq = 0;
	const bpending = new Map();
	bws.onmessage = (event) => {
		const msg = JSON.parse(event.data);
		if (msg.id && bpending.has(msg.id)) {
			const { resolve, reject } = bpending.get(msg.id);
			bpending.delete(msg.id);
			msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
		}
	};
	const bsend = (method, params = {}) => new Promise((resolve, reject) => {
		const id = ++bseq;
		bpending.set(id, { resolve, reject });
		bws.send(JSON.stringify({ id, method, params }));
	});

	return {
		port: wsPort,
		chrome,
		send: bsend,
		async newPage({ url, width = 390, height = 844, dpr = 2 }) {
			const { targetId } = await bsend("Target.createTarget", { url: "about:blank" });
			await sleep(300);
			const pages = await fetch(`http://127.0.0.1:${wsPort}/json/list`).then((r) => r.json());
			const target = pages.find((t) => t.targetId === targetId) || pages.find((t) => t.type === "page");
			const page = await attachPage(target, { url, width, height, dpr }, bsend);
			await page.navigate(url);
			return page;
		},
		async close() {
			try { await bsend("Browser.close"); } catch { /* socket may die mid-close */ }
			bws.close();
			chrome.kill();
			await sleep(300);
		},
	};
}

async function attachPage(target, { url, width, height, dpr }, bsend) {
	const ws = new WebSocket(target.webSocketDebuggerUrl);
	await new Promise((resolve, reject) => {
		ws.onopen = resolve;
		ws.onerror = () => reject(new Error("CDP websocket failed"));
	});
	let seq = 0;
	const pending = new Map();
	ws.onmessage = (event) => {
		const msg = JSON.parse(event.data);
		if (msg.id && pending.has(msg.id)) {
			const { resolve, reject } = pending.get(msg.id);
			pending.delete(msg.id);
			if (msg.error) reject(new Error(msg.error.message));
			else resolve(msg.result);
		}
	};
	const send = (method, params = {}) => new Promise((resolve, reject) => {
		const id = ++seq;
		pending.set(id, { resolve, reject });
		ws.send(JSON.stringify({ id, method, params }));
	});
	const waitEvent = (method, timeout = 15000) => new Promise((resolve, reject) => {
		const timer = setTimeout(() => reject(new Error("timeout waiting " + method)), timeout);
		const handler = (event) => {
			const msg = JSON.parse(event.data);
			if (msg.method === method) {
				clearTimeout(timer);
				ws.removeEventListener("message", handler);
				resolve(msg.params);
			}
		};
		ws.addEventListener("message", handler);
	});

	await send("Page.enable");
	await send("Runtime.enable");
	await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: dpr, mobile: true });

	const evaluate = async (fn, ...args) => {
		const result = await send("Runtime.evaluate", {
			expression: `(${fn.toString()})(...${JSON.stringify(args)})`,
			returnByValue: true,
			awaitPromise: true,
		});
		if (result.exceptionDetails) throw new Error("page threw: " + JSON.stringify(result.exceptionDetails.exception?.description || result.exceptionDetails.text).slice(0, 300));
		return result.result.value;
	};

	// Finding 199: a timeout THROWS. The old silent-falsy return let
	// fire-and-forget callers narrate phantom matches (Council 5's "reply
	// churn" finding was manufactured exactly this way). Callers that can
	// legitimately time out must catch, or use an explicit Node-side poll.
	const waitFor = async (fn, timeout = 8000, ...args) => {
		const deadline = Date.now() + timeout;
		let last;
		while (Date.now() < deadline) {
			last = await evaluate(fn, ...args).catch(() => undefined);
			if (last) return last;
			await sleep(200);
		}
		throw new Error(`waitFor timed out after ${timeout} ms; last polled value: ${JSON.stringify(last)?.slice(0, 120)}`);
	};

	return {
		evaluate,
		waitFor,
		waitEvent,
		send,
		targetId: target.targetId,
		async close() {
			try { await bsend("Target.closeTarget", { targetId: target.targetId }); } catch { /* already gone */ }
			ws.close();
		},
		async navigate(target) {
			const load = waitEvent("Page.loadEventFired", 20000);
			await send("Page.navigate", { url: target });
			await load;
			await sleep(400);
		},
		async click(selector) {
			return evaluate((sel) => {
				const el = document.querySelector(sel);
				if (!el) throw new Error("no element for " + sel);
				el.click();
				return true;
			}, selector);
		},
		async setValue(selector, value) {
			return evaluate((sel, val) => {
				const el = document.querySelector(sel);
				if (!el) throw new Error("no element for " + sel);
				el.value = val;
				el.dispatchEvent(new Event("input", { bubbles: true }));
				el.dispatchEvent(new Event("change", { bubbles: true }));
				return true;
			}, selector, value);
		},
		text: (selector) => evaluate((sel) => document.querySelector(sel)?.textContent?.trim() ?? null, selector),
		visible: (selector) => evaluate((sel) => {
			const el = document.querySelector(sel);
			return Boolean(el && el.checkVisibility());
		}, selector),
		storage: (key) => evaluate((k) => localStorage.getItem(k), key),
		async screenshot(name, outPath) {
			const shot = await send("Page.captureScreenshot", { format: "png" });
			writeFileSync(outPath, Buffer.from(shot.data, "base64"));
			return name + " -> " + outPath;
		},
	};
}

export async function openPage({ url, width = 390, height = 844, dpr = 2 }) {
	const browser = await launchBrowser();
	const page = await browser.newPage({ url, width, height, dpr });
	const originalClose = page.close;
	page.close = async () => { await originalClose(); await browser.close(); };
	return page;
}
