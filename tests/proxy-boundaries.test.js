import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

test('speech proxy reports upstream failure, bounds wait, and isolates concurrent requests', async t => {
  let mode = 'failure';
  let accepted, disconnected;
  const upstreamAccepted = new Promise(resolve => {accepted = resolve;});
  const upstreamDisconnected = new Promise(resolve => {disconnected = resolve;});
  const upstream = http.createServer((req, res) => {
    if (req.url === '/status') {
      res.writeHead(mode === 'failure' ? 503 : 200, {'content-type':'application/json'});
      return res.end(JSON.stringify({provider:'local'}));
    }
    if (mode === 'hang') return;
    if (mode === 'cancel') {
      req.resume();
      req.on('end', () => {res.once('close', disconnected); accepted();});
      return;
    }
    req.resume();
    req.on('end', () => { res.writeHead(200, {'content-type':'application/json'}); res.end(JSON.stringify({text:'ok'})); });
  });
  await new Promise(resolve => upstream.listen(0, '127.0.0.1', resolve));
  const upstreamPort = upstream.address().port;
  const portProbe = http.createServer();
  await new Promise(resolve => portProbe.listen(0, '127.0.0.1', resolve));
  const port = portProbe.address().port;
  await new Promise(resolve => portProbe.close(resolve));
  const child = spawn(process.execPath, ['server.js'], {env:{...process.env, PORT:String(port), ASR_URL:`http://127.0.0.1:${upstreamPort}`, SPEECH_TIMEOUT_MS:'600', BODY_TIMEOUT_MS:'200'}, stdio:['ignore','pipe','pipe']});
  t.after(async () => { child.kill(); upstream.closeAllConnections(); await new Promise(resolve => upstream.close(resolve)); });
  await Promise.race([once(child.stdout, 'data'), once(child, 'exit').then(() => { throw new Error('Proxy exited before listening'); }), new Promise((_, reject) => setTimeout(() => reject(new Error('Proxy startup timed out')), 2000))]);
  const base = `http://127.0.0.1:${port}`;
  let response = await fetch(`${base}/api/speech-config`);
  assert.equal(response.status, 503, 'an upstream 503 must not appear ready');
  const slowResult = await new Promise(resolve => {
    const socket = net.createConnection({host:'127.0.0.1', port}, () => socket.write('POST /api/transcribe HTTP/1.1\r\nHost: localhost\r\nContent-Length: 100\r\n\r\nx'));
    socket.setTimeout(800, () => {socket.destroy(); resolve('timeout');});
    socket.once('data', data => {socket.destroy(); resolve(data.toString());});
    socket.once('error', () => resolve('socket error'));
  });
  assert.match(slowResult, /408/, 'stalled proxy upload must be bounded');
  mode = 'cancel';
  const controller = new AbortController();
  const abandoned = fetch(`${base}/api/transcribe`, {method:'POST',body:'synthetic',signal:controller.signal}).catch(() => {});
  await upstreamAccepted;
  controller.abort();
  const released = await Promise.race([upstreamDisconnected.then(() => true), new Promise(resolve => setTimeout(() => resolve(false), 300))]);
  await abandoned;
  assert.equal(released, true, 'upstream should disconnect when client abandons request');
  mode = 'hang';
  const requests = Array.from({length:3}, () => fetch(`${base}/api/transcribe`, {method:'POST',body:'synthetic'}));
  const results = await Promise.all(requests);
  assert.deepEqual(results.map(r => r.status), [503,503,503]);
  mode = 'ready';
  response = await fetch(`${base}/api/transcribe`, {method:'POST',body:'synthetic'});
  assert.equal(response.status, 200, 'subsequent requests must recover after timeouts');
});
