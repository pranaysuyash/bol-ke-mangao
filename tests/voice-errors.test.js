import { test } from "node:test";
import assert from "node:assert/strict";
import { voiceErrorMessage, needsTranscriptReview, transcriptReviewMessage, createCaptureGuard, playbackStatus, createFallbackCounter } from "../public/voice-errors.js";

test('callbacks from failed capture cannot affect a newer capture', () => {
	const guard = createCaptureGuard();
	const first = guard.begin();
	guard.invalidate();
	const second = guard.begin();
	assert.equal(guard.isCurrent(first), false);
	assert.equal(guard.isCurrent(second), true);
});

test('review explains primary empty fallback, local-only mode, and recording cutoff', () => {
	assert.match(transcriptReviewMessage({provider:'local',fallback_reason:'primary_empty'}, false), /OpenAI.*local.*review/i);
	assert.match(transcriptReviewMessage({provider:'local'}, false), /local.*review/i);
	assert.match(transcriptReviewMessage({provider:'openai'}, true), /limit.*review/i);
});

test('truncated recordings and uncertain local fallback require review', () => {
	assert.equal(needsTranscriptReview({requires_confirmation:false}, true), true);
	assert.equal(needsTranscriptReview({requires_confirmation:true}, false), true);
	assert.equal(needsTranscriptReview({requires_confirmation:false}, false), false);
	assert.equal(needsTranscriptReview({provider:'local'}, false), true);
	assert.equal(needsTranscriptReview({provider:'openai'}, false), false);
});

test("network errors provide an actionable and honest fallback", () => {
	assert.match(voiceErrorMessage("network"), /could not connect/i);
	assert.match(voiceErrorMessage("network"), /Wispr Flow.*transcript/i);
});

// A reply that the browser voice read must not look like the good voice played.
test("the browser voice names the skipped local voice", () => {
	const text = playbackStatus({ played: true, usedFallback: true });
	assert.match(text, /browser voice/i);
	assert.match(text, /local Hindi voice was skipped/i);
	assert.notEqual(text, "Ready when you are");
	assert.ok(text.length <= 80, "the status line stays short");
});

// The other three outcomes keep their lines.
test("a played local voice and a failed playback keep their lines", () => {
	assert.equal(playbackStatus({ played: true }), "Ready when you are");
	assert.match(playbackStatus({ played: false, requiresReadback: true }), /did not finish.*confirm/i);
	assert.match(playbackStatus({ played: false }), /unavailable/i);
});

test("a stopped reply says the user stopped it", () => {
	const withReadback = playbackStatus({ played: false, requiresReadback: true, stopped: true });
	assert.match(withReadback, /^Reply stopped\./);
	assert.match(withReadback, /confirm/i);
	assert.ok(withReadback.length <= 90, "the status line stays short");
	assert.equal(playbackStatus({ played: false, stopped: true }), "Reply stopped. Read the reply on screen.");
	assert.notEqual(withReadback, playbackStatus({ played: false, requiresReadback: true }), "a stop is not a failed player");
});

test("permission and device errors give specific recovery steps", () => {
	assert.match(voiceErrorMessage("not-allowed"), /permissions/i);
	assert.match(voiceErrorMessage("audio-capture"), /microphone/i);
	assert.match(voiceErrorMessage("no-speech"), /start recording/i);
});

test("fallback counter counts reasons only, never reply text (finding 119)", () => {
  const counter = createFallbackCounter();
  counter.record("unmapped");
  counter.record("unmapped");
  counter.record("speak-failed");
  counter.record("something-else");
  assert.deepEqual(counter.snapshot(), {unmapped: 2, "speak-failed": 1});
});

test("fallback counter ignores inherited property names", () => {
  const counter = createFallbackCounter();
  counter.record("toString");
  counter.record("constructor");
  assert.deepEqual(counter.snapshot(), {unmapped: 0, "speak-failed": 0});
});

test("voiceNavigation recognises hands-free phrases and nothing else", async () => {
  const { voiceNavigation } = await import("../public/voice-errors.js");
  assert.equal(voiceNavigation("ruk jao"), "stop-reply");
  assert.equal(voiceNavigation("customer order"), "customer");
  assert.equal(voiceNavigation("restock"), "restock");
  assert.equal(voiceNavigation("naya order banao"), "new-customer");
  assert.equal(voiceNavigation("chai 100 gram 4 packet"), null);
  assert.equal(voiceNavigation("save karo"), null, "save stays an engine command, not navigation");
});

test("voiceNavigation round 2: repeat and help, still nothing destructive", async () => {
  const { voiceNavigation, voiceCustomerSelect } = await import("../public/voice-errors.js");
  assert.equal(voiceNavigation("phir se sunao"), "repeat-reply");
  assert.equal(voiceNavigation("dubara bolo"), "repeat-reply");
  assert.equal(voiceNavigation("kya bolu"), "help");
  assert.equal(voiceNavigation("madad karo"), "help");
  assert.equal(voiceNavigation("delete karo"), null, "delete-by-voice stays off (OD-J)");
  assert.equal(voiceNavigation("undo karo"), null, "undo-by-voice stays off (OD-J)");
});

test("finding 130: mode words are exact-match only — dictation containing them is order speech", async () => {
  const { voiceNavigation } = await import("../public/voice-errors.js");
  assert.equal(voiceNavigation("customer order mein do packet chai likho"), null,
    "a dictation containing 'customer order' must reach the parser, not switch mode");
  assert.equal(voiceNavigation("restock ke liye bol rahe hain"), null,
    "a dictation containing 'restock' must reach the parser");
  assert.equal(voiceNavigation("customer order"), "customer", "the bare phrase still navigates");
  assert.equal(voiceNavigation("restock"), "restock", "the bare word still navigates");
  assert.equal(voiceNavigation("  customer order  "), "customer", "trimmed exact match");
});

test("voiceCustomerSelect picks a unique existing customer by name only", async () => {
  const { voiceCustomerSelect } = await import("../public/voice-errors.js");
  const customers = [{uid: "u1", name: "Anita"}, {uid: "u2", name: "Ravi"}, {uid: "u3", name: "Anita"}];
  assert.equal(voiceCustomerSelect("Anita", customers), null, "duplicate names are ambiguous");
  assert.equal(voiceCustomerSelect("Ravi ka order dikhao", customers), "u2");
  assert.equal(voiceCustomerSelect("ravi", customers), "u2");
  assert.equal(voiceCustomerSelect("chai 100 gram", customers), null);
  assert.equal(voiceCustomerSelect("customer ka naam Anita", customers), null, "naming is not selecting");
});
