// Test-only fixture: accelerates the capture limit and replaces microphone and
// transcription with deterministic in-memory fakes. Never loaded by the app.
const originalTimeout = window.setTimeout.bind(window);
window.setTimeout = (callback, delay, ...args) => originalTimeout(callback, delay === 29000 ? 250 : delay, ...args);
const originalFetch = window.fetch.bind(window);
window.fetch = (url, ...args) => {
  if (url === '/api/speech-config') return Promise.resolve(new Response(JSON.stringify({provider:'local'}), {headers:{'Content-Type':'application/json'}}));
  if (url === '/api/transcribe') return Promise.resolve(new Response(JSON.stringify({text:'chai 100 gram 4 packet likho', provider:'local'}), {headers:{'Content-Type':'application/json'}}));
  return originalFetch(url, ...args);
};
Object.defineProperty(navigator, 'mediaDevices', {value:{
  async getUserMedia() { const track = {stop(){}, getSettings(){return {};}}; return {getTracks(){return [track];}, getAudioTracks(){return [track];}}; },
  async enumerateDevices() { return []; },
}});
window.MediaRecorder = class {
  constructor() { this.state='inactive'; this.mimeType='audio/webm'; }
  start() { this.state='recording'; }
  stop() { this.state='inactive'; this.ondataavailable({data:new Blob(['test-audio'])}); queueMicrotask(() => this.onstop()); }
};
