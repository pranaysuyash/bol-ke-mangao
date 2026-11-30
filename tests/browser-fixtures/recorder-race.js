// Test-only fixture: the first recorder errors and emits a delayed stop.
const realFetch = window.fetch.bind(window);
window.fetch = (url, ...args) => url === '/api/speech-config'
  ? Promise.resolve(new Response(JSON.stringify({provider:'local'}), {headers:{'Content-Type':'application/json'}}))
  : realFetch(url, ...args);
Object.defineProperty(navigator, 'mediaDevices', {value:{
  async getUserMedia() { const track = {stop(){}, getSettings(){return {};}}; return {getTracks(){return [track];}, getAudioTracks(){return [track];}}; },
  async enumerateDevices() { return []; },
}});
let count = 0;
window.MediaRecorder = class {
  constructor() { this.state='inactive'; this.mimeType='audio/webm'; this.number=++count; }
  start() {
    this.state='recording';
    if (this.number === 1) setTimeout(() => {
      this.state='inactive'; this.onerror();
      setTimeout(() => this.onstop(), 5000);
    }, 300);
  }
  stop() { this.state='inactive'; this.onstop(); }
};
