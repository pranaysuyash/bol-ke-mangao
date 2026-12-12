// Catalog-add (T30/OD-K) browser run: the chip Add click-through, the voice
// decline into the observations inbox, the reload persistence of added SKUs,
// and the finding-153 provider-line capture pair. Drives the real page over
// the transcript path (no microphone), like the other manual fixtures.
//
//   node tests/browser-fixtures/catalog-add-run.mjs <base-url> <evidence-dir>
//
// Manual fixture: demonstrates UI state, not microphone accuracy or
// production readiness.
//
// Finding 198 re-pin (12 December 2026): the original run used "namak do
// packet", which fired the offer before the OD-A seed landed; namak-1000 is
// now a seed SKU and the utterance reroutes to the choose-pack clarification
// (see the dated addendum in docs/evidence/catalog-add-run-2026-12-12.md).
// The demo subject is now "jeera", which is genuinely out of catalog, so the
// recorded flow reproduces against today's tree.

import { openPage } from "./cdp-lib.mjs";
import { join } from "node:path";

const base = process.argv[2] || "http://127.0.0.1:3111/";
const out = process.argv[3] || "docs/evidence";
const CATALOG_KEY = "bol-ke-mangao-catalog-v1";
const OBSERVATIONS_KEY = "bol-ke-mangao-observations-v1";

const results = [];
const record = (step, assertion, detail) => {
	results.push({ step, assertion, detail, pass: assertion === true || String(assertion).startsWith("OK ") });
	console.log(`${results.length}. ${step} -> ${assertion === true ? "OK" : assertion} ${detail ? "| " + detail : ""}`);
};

const page = await openPage({ url: base });

try {
	// 1. Provider line visible with the help disclosure closed (finding 153).
	await page.waitFor(() => document.querySelector("#speech-provider")?.textContent?.trim() !== "Checking speech service…", 12000);
	const providerText = await page.text("#speech-provider");
	record("provider line text (help closed)", typeof providerText === "string" && providerText.length > 0, providerText);
	record("provider line visible (help closed)", await page.visible("#speech-provider"));
	record("shot", true, (await page.screenshot("provider", join(out, "provider-line-closed-390.png"))));

	// 2. Provider line still visible with the help disclosure open (153 after-half).
	await page.click("#voice-help summary");
	await page.waitFor(() => document.querySelector("#voice-help")?.open === true, 4000);
	record("provider line visible (help open)", await page.visible("#speech-provider"));
	record("shot", true, (await page.screenshot("provider-open", join(out, "provider-line-open-390.png"))));
	await page.click("#voice-help summary");

	// 3. Deterministic silent replies for the rest of the run.
	await page.evaluate(() => { const el = document.querySelector("#spoken-replies"); if (el.checked) el.click(); });
	record("spoken replies off", await page.evaluate(() => !document.querySelector("#spoken-replies").checked));

	// 4. Decline path: offer -> nahi -> observation recorded + visible.
	await page.setValue("#transcript", "jeera do packet");
	await page.click("#use");
	await page.waitFor(() => /Add kar dun\?/.test(document.querySelector("#reply")?.textContent || ""), 6000);
	record("offer ask", /Add kar dun\?/.test(await page.text("#reply")));
	const chipVisible = await page.visible('#request-summary button.row-remove');
	record("chip Add button visible", chipVisible);
	await page.click('#request-summary button.row-remove');
	await page.waitFor(() => /Add kar dun\?/.test(document.querySelector("#reply")?.textContent || ""), 4000);
	record("chip Add starts the same offer", /Add kar dun\?/.test(await page.text("#reply")));
	await page.setValue("#transcript", "nahi");
	await page.click("#use");
	await page.waitFor(() => /add nahi kiya/.test(document.querySelector("#reply")?.textContent || ""), 6000);
	record("decline wording", /add nahi kiya/.test(await page.text("#reply")));
	const obs = JSON.parse(await page.storage(OBSERVATIONS_KEY) || "[]");
	record("observation recorded", obs.includes("jeera"), JSON.stringify(obs));
	record("observations block visible", await page.visible("#observations-block"));
	record("shot", true, (await page.screenshot("decline", join(out, "catalog-decline-390.png"))));

	// 5. Add path: offer -> chip Add -> haan -> pack -> order applies.
	await page.setValue("#transcript", "jeera do packet");
	await page.click("#use");
	await page.waitFor(() => /Add kar dun\?/.test(document.querySelector("#reply")?.textContent || ""), 6000);
	await page.click('#request-summary button.row-remove');
	await page.setValue("#transcript", "haan");
	await page.click("#use");
	await page.waitFor(() => /Kitne gram wala pack jeera mein add karun\?/.test(document.querySelector("#reply")?.textContent || ""), 6000);
	record("pack capture ask", /Kitne gram wala pack jeera mein add karun\?/.test(await page.text("#reply")));
	await page.setValue("#transcript", "500 gram");
	await page.click("#use");
	await page.waitFor(() => /500 gram jeera ke 2 packet/.test(document.querySelector("#reply")?.textContent || ""), 8000);
	const appliedReply = await page.text("#reply");
	record("order applied after add", /500 gram jeera ke 2 packet/.test(appliedReply), appliedReply?.slice(0, 60));
	record("badge NOT SAVED after apply", (await page.text("#save-state")) === "NOT SAVED");
	record("shot", true, (await page.screenshot("applied", join(out, "catalog-add-applied-390.png"))));

	// 6. Save, then prove the added SKU persists across a reload.
	// An applied change must be reviewed before Save (finding 44/29 trust gate).
	await page.waitFor(() => document.querySelector("#review-readback")?.checkVisibility() === true, 6000);
	await page.click("#review-readback");
	await page.click("#save");
	await page.waitFor(() => document.querySelector("#save-state")?.textContent?.trim() === "SAVED ON DEVICE", 6000);
	record("draft saved", (await page.text("#save-state")) === "SAVED ON DEVICE");
	const storedCatalog = await page.storage(CATALOG_KEY);
	record("catalog key written", Boolean(storedCatalog) && storedCatalog.includes("jeera"), (storedCatalog || "").slice(0, 80));

	await page.navigate(base);
	await page.waitFor(() => /Ready when you are|Local speech service/.test(document.querySelector("#speech-provider")?.textContent || "") || true, 8000);
	await page.setValue("#transcript", "jeera 500 gram ke 3 packet likho");
	await page.click("#use");
	await page.waitFor(() => /500 gram jeera ke 3 packet/.test(document.querySelector("#reply")?.textContent || ""), 8000);
	const persisted = /500 gram jeera ke 3 packet/.test(await page.text("#reply"));
	record("added SKU orderable after reload", persisted, "the reload-loadCatalog path");
	record("shot", true, (await page.screenshot("persisted", join(out, "catalog-persist-reload-390.png"))));
} finally {
	const failed = results.filter((r) => !(r.pass));
	for (const f of failed) console.log("FAILED: " + f.step + " | " + f.detail);
	await page.close();
	process.exit(failed.length ? 1 : 0);
}
