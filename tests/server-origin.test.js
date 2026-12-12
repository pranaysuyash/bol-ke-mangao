import { test } from "node:test";
import assert from "node:assert/strict";
import { isAllowedSpeechOrigin } from "../server.js";

// Item 9 (product-gaps batch): LAN/phone speech origins are an explicit
// operator allowlist, never a wildcard. Default (env unset) is exactly
// the historical loopback-only rule.
test("loopback origins pass with no env configured", () => {
	assert.equal(isAllowedSpeechOrigin("http://localhost:3000", "localhost:3000", {}), true);
	assert.equal(isAllowedSpeechOrigin("http://127.0.0.1:39997", "127.0.0.1:39997", {}), true);
	assert.equal(isAllowedSpeechOrigin("http://[::1]:3000", "[::1]:3000", {}), true);
	assert.equal(isAllowedSpeechOrigin("https://localhost:3443", "localhost:3443", {}), true, "https loopback serves the TLS LAN profile");
});

test("foreign and mismatched origins are rejected by default", () => {
	assert.equal(isAllowedSpeechOrigin("https://evil.example.com", "localhost:3000", {}), false);
	assert.equal(isAllowedSpeechOrigin("http://192.168.1.20:3000", "192.168.1.20:3000", {}), false);
	assert.equal(isAllowedSpeechOrigin("http://localhost:3000", "otherhost:3000", {}), false);
	assert.equal(isAllowedSpeechOrigin("not a url", "localhost:3000", {}), false);
});

test("BOL_ALLOWED_ORIGINS admits exactly the listed origin on the matching host", () => {
	const env = { BOL_ALLOWED_ORIGINS: "http://192.168.1.20:3000, http://192.168.1.21:3000/" };
	assert.equal(isAllowedSpeechOrigin("http://192.168.1.20:3000", "192.168.1.20:3000", env), true);
	assert.equal(isAllowedSpeechOrigin("http://192.168.1.21:3000", "192.168.1.21:3000", env), true, "trailing slash in env entry is normalized");
	assert.equal(isAllowedSpeechOrigin("http://192.168.1.99:3000", "192.168.1.99:3000", env), false, "unlisted LAN host stays rejected");
	assert.equal(isAllowedSpeechOrigin("http://192.168.1.20:3000", "evil.example.com", env), false, "listed origin on a mismatched Host header stays rejected");
	assert.equal(isAllowedSpeechOrigin("https://192.168.1.20:3000", "192.168.1.20:3000", env), false, "scheme must match the listed origin exactly");
});
