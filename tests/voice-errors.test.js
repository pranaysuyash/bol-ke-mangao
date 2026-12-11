import { test } from "node:test";
import assert from "node:assert/strict";
import { voiceErrorMessage, needsTranscriptReview, transcriptReviewMessage, createCaptureGuard, playbackStatus } from "../public/voice-errors.js";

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

test("permission and device errors give specific recovery steps", () => {
	assert.match(voiceErrorMessage("not-allowed"), /permissions/i);
	assert.match(voiceErrorMessage("audio-capture"), /microphone/i);
	assert.match(voiceErrorMessage("no-speech"), /start recording/i);
});
