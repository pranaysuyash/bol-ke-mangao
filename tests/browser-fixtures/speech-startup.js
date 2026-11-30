// Test-only fixture: speech status becomes available after an initial failure.
const realFetch = window.fetch.bind(window);
const realTimeout = window.setTimeout.bind(window);
let statusCalls = 0;
window.setTimeout = (callback, delay, ...args) => realTimeout(callback, delay === 2000 ? 100 : delay, ...args);
window.fetch = (url, ...args) => {
  if (url === '/api/speech-config') {
    statusCalls++;
    const ready = statusCalls > 1;
    return Promise.resolve(new Response(JSON.stringify({provider:ready ? 'local' : 'unavailable'}), {status:ready ? 200 : 503, headers:{'Content-Type':'application/json'}}));
  }
  return realFetch(url, ...args);
};
