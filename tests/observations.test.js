import { test } from "node:test";
import assert from "node:assert/strict";
import { recordObservation, readObservations, clearObservations } from "../public/observations.js";

function fakeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test("observations dedupe, cap at 20, and clear on delete-all wiring", () => {
  const s = fakeStorage();
  recordObservation(s, "Namak");
  recordObservation(s, "namak");
  recordObservation(s, "  jeera  ");
  assert.deepEqual(readObservations(s), ["jeera", "namak"], "newest first");
  for (let i = 0; i < 25; i++) recordObservation(s, `item${i}`);
  assert.equal(readObservations(s).length, 20, "bounded at 20, oldest dropped");
  clearObservations(s);
  assert.deepEqual(readObservations(s), []);
});

test("observations ignore empty and malformed storage safely", () => {
  const s = fakeStorage();
  recordObservation(s, "   ");
  assert.deepEqual(readObservations(s), []);
  s.setItem("bol-ke-mangao-observations-v1", "not json");
  assert.deepEqual(readObservations(s), []);
});
