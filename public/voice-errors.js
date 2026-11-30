export function createCaptureGuard() {
	let generation = 0;
	return {
		begin: () => ++generation,
		invalidate: () => { generation++; },
		isCurrent: (attempt) => attempt === generation,
	};
}

export function needsTranscriptReview(result, limitReached) {
	return Boolean(limitReached || result?.requires_confirmation || result?.provider === 'local');
}

export function transcriptReviewMessage(result, limitReached) {
	const prefix = limitReached ? 'Recording reached its limit. ' : '';
	if (result?.fallback_reason === 'local_empty') return `${prefix}Local recognition returned no words. Review the OpenAI transcript and draft type, then press Use transcript.`;
	if (result?.fallback_reason === 'primary_empty') return `${prefix}OpenAI returned no words. Local recovery may be inaccurate; review the transcript and draft type, then press Use transcript.`;
	if (result?.provider === 'local') return `${prefix}Local recognition may be inaccurate; review the transcript and draft type, then press Use transcript.`;
	return `${prefix}Review the transcript and draft type, then press Use transcript.`;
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
