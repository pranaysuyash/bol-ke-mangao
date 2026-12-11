import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createAppServer, resolveBindHost } from "../server.js";

test("binds to loopback when HOST is not set", () => {
  assert.equal(resolveBindHost({}), "127.0.0.1");
  assert.equal(resolveBindHost({ PORT: "39999" }), "127.0.0.1");
  assert.equal(resolveBindHost({ HOST: "   " }), "127.0.0.1");
});

test("honours a deliberate HOST opt-in", () => {
  assert.equal(resolveBindHost({ HOST: "0.0.0.0" }), "0.0.0.0");
  assert.equal(resolveBindHost({ HOST: "192.168.1.4" }), "192.168.1.4");
});

test("the container keeps its bind opt-in while the host publishes loopback", async () => {
  const dockerfile = await readFile(new URL("../Dockerfile", import.meta.url), "utf8");
  const compose = await readFile(new URL("../docker-compose.yml", import.meta.url), "utf8");
  assert.match(dockerfile, /^ENV HOST=0\.0\.0\.0$/m);
  assert.match(compose, /^\s+HOST:\s*"?0\.0\.0\.0"?\s*$/m);
  assert.match(compose, /^\s+-\s*"127\.0\.0\.1:3000:3000"\s*$/m);
  assert.doesNotMatch(compose, /^\s+-\s*"[^"]*0\.0\.0\.0:3000:3000"\s*$/m);
});

test("the speech service stays internal and is never published on the host", async () => {
  const compose = await readFile(new URL("../docker-compose.yml", import.meta.url), "utf8");
  const asr = compose.slice(compose.indexOf("\n  asr:"));
  assert.match(asr, /^\s+expose:\s*$/m, "the speech service must stay on the compose network");
  assert.match(asr, /^\s+-\s*"8001"\s*$/m);
  // A published port would expose an unauthenticated, billable route to the host.
  assert.doesNotMatch(asr, /^\s+ports:\s*$/m);
  assert.doesNotMatch(compose, /8001:8001/);
});

test("the default server listens on loopback only and serves the app", async () => {
  const server = createAppServer();
  await new Promise((done, fail) => {
    server.once("error", fail);
    server.listen(0, resolveBindHost({}), done);
  });
  try {
    const { address, family, port } = server.address();
    assert.equal(address, "127.0.0.1");
    assert.equal(family, "IPv4");
    const response = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.match(response.headers.get("content-security-policy"), /default-src 'self'/);
    assert.match(response.headers.get("content-security-policy"), /frame-ancestors 'none'/);
    assert.equal(response.headers.get("referrer-policy"), "no-referrer");
    assert.equal(response.headers.get("x-frame-options"), "DENY");
    assert.match(response.headers.get("permissions-policy"), /microphone=\(self\)/);
    assert.match(await response.text(), /Bol Ke Mangao/);
    const script = await fetch(`http://127.0.0.1:${port}/app.js`);
    assert.equal(script.status, 200);
    assert.equal(script.headers.get("cache-control"), "no-store");
    assert.equal(script.headers.get("x-frame-options"), "DENY", "every response carries the headers");
  } finally {
    await new Promise((done) => server.close(done));
  }
});
