import { test } from "node:test";
import assert from "node:assert/strict";
const base = process.env.TEST_APP_URL || 'http://localhost:3000';
const url = `${base}/api/transcribe`;
test('cross-origin websites cannot trigger transcription', async () => {
	const r = await fetch(url, {method: 'POST', headers: {Origin: 'https://example.com', 'Content-Type': 'text/plain'}, body: 'invalid audio'});
	assert.equal(r.status, 403);
});
test('cross-origin websites cannot trigger speech and same-origin requests still work', async () => {
	const cross = await fetch(`${base}/api/speak`, {method:'POST', headers:{Origin:'https://example.com', 'Content-Type':'text/plain'}, body:'{}'});
	assert.equal(cross.status, 403);
	const same = await fetch(url, {method:'POST', headers:{Origin:base, 'Content-Type':'text/plain'}, body:'invalid audio'});
	assert.equal(same.status, 422);
});
test('malformed origins and oversized recordings are rejected', async () => {
	const badOrigin = await fetch(url, {method:'POST', headers:{Origin:'null'}, body:'invalid audio'});
	assert.equal(badOrigin.status, 403);
	const oversized = await fetch(url, {method:'POST', body:Buffer.alloc(8 * 1024 * 1024 + 1)});
	assert.equal(oversized.status, 413);
});
function silence() {
	const samples = 16000;
	const wav = Buffer.alloc(44 + samples * 2);
	wav.write("RIFF", 0);
	wav.writeUInt32LE(wav.length - 8, 4);
	wav.write("WAVEfmt ", 8);
	wav.writeUInt32LE(16, 16);
	wav.writeUInt16LE(1, 20);
	wav.writeUInt16LE(1, 22);
	wav.writeUInt32LE(16000, 24);
	wav.writeUInt32LE(32000, 28);
	wav.writeUInt16LE(2, 32);
	wav.writeUInt16LE(16, 34);
	wav.write("data", 36);
	wav.writeUInt32LE(samples * 2, 40);
	return wav;
}
test("local transcription rejects malformed recordings", async () => {
	const r = await fetch(url, { method: "POST", body: "invalid audio" });
	assert.equal(r.status, 422);
	assert.match((await r.json()).error, /recording/i);
});
test("local transcription rejects silence without inventing an order", async () => {
	const r = await fetch(url, { method: "POST", body: silence() });
	assert.equal(r.status, 422);
	assert.match((await r.json()).error, /no clear sound/i);
});

test("local Hindi voice returns real WAV audio without API keys", async () => {
	const response = await fetch(`${base}/api/speak`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ text: "100 ग्राम चाय के 4 पैकेट।" }),
	});
	assert.equal(response.status, 200);
	assert.match(response.headers.get("content-type"), /audio\/wav/);
	const audio = Buffer.from(await response.arrayBuffer());
	assert.equal(audio.subarray(0, 4).toString(), "RIFF");
	assert.ok(audio.length > 10000);
});

test("local voice rejects oversized text", async () => {
	const response = await fetch(`${base}/api/speak`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ text: "x".repeat(5000) }),
	});
	assert.equal(response.status, 413);
});
