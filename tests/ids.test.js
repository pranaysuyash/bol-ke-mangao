import test from "node:test";
import assert from "node:assert/strict";
import { createUid } from "../public/ids.js";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

test("prefers crypto.randomUUID when the page has it", () => {
  assert.equal(createUid({ randomUUID: () => "from-random-uuid" }), "from-random-uuid");
});

test("builds a UUID v4 from getRandomValues on an insecure origin", () => {
  // A plain-HTTP LAN page has no randomUUID, only getRandomValues.
  const source = {
    getRandomValues(bytes) {
      bytes.fill(0xab);
      return bytes;
    },
  };
  assert.match(createUid(source), UUID_V4);
});

test("keeps different drafts apart when the random bytes differ", () => {
  let calls = 0;
  const source = {
    getRandomValues(bytes) {
      bytes.fill(calls++);
      return bytes;
    },
  };
  assert.notEqual(createUid(source), createUid(source));
});

test("uses the browser crypto object by default", () => {
  assert.match(createUid(), UUID_V4);
});

test("names the missing capability instead of returning a broken id", () => {
  assert.throws(() => createUid({}), /cannot create a draft id/);
});
