// Test-only fixture: browser speech emits an error; point ASR_URL at a closed
// local port as well to simulate the local voice endpoint being unavailable.
Object.defineProperty(window, 'speechSynthesis', {value:{
  cancel() {},
  speak(utterance) { queueMicrotask(() => utterance.onerror()); },
}});
