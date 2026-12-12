import test from "node:test";
import assert from "node:assert/strict";
import { createAppServer, createSpeechLimiter, DEFAULT_SPEECH_LIMIT, resolveBindHost, resolvePort, resolveSpeechLimit } from "../server.js";

test("PORT must be a whole number in range", () => {
  assert.equal(resolvePort({}), 3000);
  assert.equal(resolvePort({PORT: "  "}), 3000);
  assert.equal(resolvePort({PORT: "3111"}), 3111);
  for (const bad of ["0", "65536", "abc", "3.5", "-1"]) {
    assert.throws(() => resolvePort({PORT: bad}), /PORT must be a whole number/, bad);
  }
});

test("the speech cap default is a measured value, and the env can change it", () => {
  assert.equal(DEFAULT_SPEECH_LIMIT, 40);
  assert.equal(resolveSpeechLimit({}), 40, "unset uses the measured default");
  assert.equal(resolveSpeechLimit({SPEECH_REQUESTS_PER_MINUTE: "  "}), 40);
  assert.equal(resolveSpeechLimit({SPEECH_REQUESTS_PER_MINUTE: "abc"}), 40, "a bad value does not close the route");
  assert.equal(resolveSpeechLimit({SPEECH_REQUESTS_PER_MINUTE: "0"}), 40, "0 means unset, not a closed route");
  assert.equal(resolveSpeechLimit({SPEECH_REQUESTS_PER_MINUTE: "12"}), 12);
  assert.equal(resolveSpeechLimit({SPEECH_REQUESTS_PER_MINUTE: "9999"}), 600, "the cap stays bounded");
});

test("the limiter counts a rolling window per route and names the wait", () => {
  let at = 1000;
  const limiter = createSpeechLimiter({limit: 2, windowMs: 60000, now: () => at});
  assert.equal(limiter.take("/api/transcribe").ok, true);
  assert.equal(limiter.take("/api/transcribe").ok, true);
  const refused = limiter.take("/api/transcribe");
  assert.equal(refused.ok, false);
  assert.ok(refused.retryAfter >= 1, "a refusal names the wait");
  assert.equal(limiter.take("/api/speak").ok, true, "each route has its own allowance");
  at += 60001;
  assert.equal(limiter.take("/api/transcribe").ok, true, "the window frees the slot");
});

test("the speech routes refuse a burst with 429 and keep serving the page", async () => {
  const server = createAppServer({speechLimit: 2});
  await new Promise((done, fail) => {
    server.once("error", fail);
    server.listen(0, resolveBindHost({}), done);
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    for (let i = 0; i < 2; i += 1) {
      const response = await fetch(`${base}/api/transcribe`, {method: "POST", body: "synthetic"});
      assert.notEqual(response.status, 429, "the allowance is not a refusal");
    }
    const refused = await fetch(`${base}/api/transcribe`, {method: "POST", body: "synthetic"});
    assert.equal(refused.status, 429);
    assert.ok(Number(refused.headers.get("retry-after")) >= 1);
    assert.match(await refused.text(), /Too many speech requests/);
    const speak = await fetch(`${base}/api/speak`, {method: "POST", body: "{}"});
    assert.notEqual(speak.status, 429, "the other route still has its own allowance");
    const page = await fetch(`${base}/`);
    assert.equal(page.status, 200, "the page is not capped");
  } finally {
    await new Promise((done) => server.close(done));
  }
});
