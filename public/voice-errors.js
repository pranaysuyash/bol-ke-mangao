export function createCaptureGuard() {
	let generation = 0;
	return {
		begin: () => ++generation,
		invalidate: () => { generation++; },
		isCurrent: (attempt) => attempt === generation,
	};
}

// The record control needs one engine. The local service comes first, because it
// keeps audio on this machine. A browser with its own recogniser can still hear
// the shopkeeper when that service is down, and the typed transcript is the last
// path. The engine decides the record path, not the reply path.
export function chooseRecognitionEngine({ serviceReady, hasBrowserRecognition }) {
	if (serviceReady) return 'service';
	if (hasBrowserRecognition) return 'browser';
	return 'none';
}

// A quiet retry may run four times. The outage line belongs to the first
// decision, or to a real change of engine, so a late retry cannot overwrite a
// question or a reply the user is reading. Returns null when nothing changed.
export function engineStatusChange(previous, next) {
	return previous === next ? null : recognitionStatus(next);
}

export function recognitionStatus(engine) {
	if (engine === 'service') return 'Ready when you are';
	if (engine === 'browser') return 'Local speech service is offline. This browser will listen instead.';
	return 'Voice recognition is not ready. Retry, or type in the transcript field.';
}

export function needsTranscriptReview(result, limitReached) {
	return Boolean(limitReached || result?.requires_confirmation || result?.provider === 'local' || result?.provider === 'browser');
}

export function transcriptReviewMessage(result, limitReached) {
	const prefix = limitReached ? 'Recording reached its limit. ' : '';
	if (result?.fallback_reason === 'local_empty') return `${prefix}Local recognition returned no words. Review the OpenAI transcript and draft type, then press Use transcript.`;
	if (result?.fallback_reason === 'primary_empty') return `${prefix}OpenAI returned no words. Local recovery may be inaccurate; review the transcript and draft type, then press Use transcript.`;
	if (result?.provider === 'browser') return `${prefix}This browser heard the words, not the local service. Review the transcript and draft type, then press Use transcript.`;
	if (result?.provider === 'local') return `${prefix}Local recognition may be inaccurate; review the transcript and draft type, then press Use transcript.`;
	return `${prefix}Review the transcript and draft type, then press Use transcript.`;
}

// The one status line for a reply. The local Hindi voice is the good voice, so a
// reply read by the browser voice must say that the local voice was skipped,
// instead of going back to the idle line.
export function playbackStatus({ played, requiresReadback = false, usedFallback = false }) {
	if (!played && requiresReadback)
		return "Audio did not finish. Review the draft on screen and confirm below before saving.";
	if (!played) return "Audio unavailable. Read the reply on screen.";
	if (usedFallback) return "The browser voice read this reply. The local Hindi voice was skipped.";
	return "Ready when you are";
}

export function voiceErrorMessage(code) {
	switch (code) {
		case "network":
			return "The browser speech service could not connect. Use Wispr Flow in the transcript field below, then press Use transcript.";
		case "not-allowed":
		case "service-not-allowed":
			return "Microphone or speech recognition access was blocked. Check browser permissions or use Wispr Flow in the transcript field below.";
		case "no-speech":
			return "No speech was detected. Tap Start recording, speak after Listening appears, then tap Stop recording, or use the transcript field below.";
		case "audio-capture":
			return "No working microphone was found. Check the microphone or use the transcript field below.";
		default:
			return "Speech recognition did not finish. Try again or use Wispr Flow in the transcript field below.";
	}
}
