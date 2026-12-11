import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
	chooseRecognitionEngine,
	recognitionStatus,
	engineStatusChange,
	needsTranscriptReview,
	transcriptReviewMessage,
} from "../public/voice-errors.js";

const app = await readFile(new URL("../public/app.js", import.meta.url), "utf8");

// The local service keeps audio on this machine, so it stays first. A browser
// with its own recogniser is the second engine, and the typed field is the last.
test("the engine order is service, browser, then none", () => {
	assert.equal(chooseRecognitionEngine({ serviceReady: true, hasBrowserRecognition: true }), "service");
	assert.equal(chooseRecognitionEngine({ serviceReady: true, hasBrowserRecognition: false }), "service");
	assert.equal(chooseRecognitionEngine({ serviceReady: false, hasBrowserRecognition: true }), "browser");
	assert.equal(chooseRecognitionEngine({ serviceReady: false, hasBrowserRecognition: false }), "none");
});

// A service outage must not leave "not ready" on screen when the browser can hear.
test("an outage with a browser engine does not say not ready", () => {
	const browser = recognitionStatus("browser");
	assert.match(browser, /offline/i);
	assert.match(browser, /browser will listen/i);
	assert.doesNotMatch(browser, /not ready/i);
	assert.equal(recognitionStatus("service"), "Ready when you are");
	assert.match(recognitionStatus("none"), /not ready.*transcript/i);
});

// A browser transcript must not change the draft by itself.
test("a browser transcript needs review and never applies itself", () => {
	assert.equal(needsTranscriptReview({ provider: "browser" }, false), true);
	const message = transcriptReviewMessage({ provider: "browser" }, false);
	assert.match(message, /browser/i);
	assert.match(message, /review the transcript/i);
	assert.match(message, /Use transcript/i);
});

// The check runs up to four times. The outage line belongs to the first decision,
// so the three quiet retries must write nothing at all.
test("a quiet retry does not rewrite the outage line", () => {
	assert.equal(engineStatusChange("browser", "browser"), null);
	assert.equal(engineStatusChange("none", "none"), null);
	const attempts = [null, "browser", "browser", "browser", "browser"];
	const written = attempts.slice(1)
		.map((next, index) => engineStatusChange(attempts[index], next))
		.filter(Boolean);
	assert.deepEqual(written, [recognitionStatus("browser")], "the first check speaks, the retries stay quiet");
});

test("a changed engine writes its own line", () => {
	assert.equal(engineStatusChange("browser", "none"), recognitionStatus("none"));
	assert.equal(engineStatusChange("none", "browser"), recognitionStatus("browser"));
	assert.equal(engineStatusChange(null, "service"), recognitionStatus("service"));
});

// The record button must reach the browser path, or the engine decision is dead code.
test("the record button takes the browser path when the service is down", () => {
	assert.match(app, /if \(recognitionEngine === "browser"\) return startBrowserRecording\(\);/);
	// The quiet retry path must go through the change check, not the line itself.
	assert.match(app, /const previous = recognitionEngine;/);
	assert.match(app, /const line = engineStatusChange\(previous, recognitionEngine\);\s*\n\s*if \(line\) status\(line\);/);
	assert.match(app, /function startBrowserRecording\(\)/);
	assert.match(app, /if \(browserRecognition\) \{ status\("Processing…"\); browserRecognition\.stop\(\); return; \}/);
});
