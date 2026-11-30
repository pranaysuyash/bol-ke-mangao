import { test } from "node:test";
import assert from "node:assert/strict";
import { voiceErrorMessage, needsTranscriptReview, transcriptReviewMessage, createCaptureGuard } from "../public/voice-errors.js";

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

test("permission and device errors give specific recovery steps", () => {
	assert.match(voiceErrorMessage("not-allowed"), /permissions/i);
	assert.match(voiceErrorMessage("audio-capture"), /microphone/i);
	assert.match(voiceErrorMessage("no-speech"), /start recording/i);
});
