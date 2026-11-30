import {test} from 'node:test';
import assert from 'node:assert/strict';
import {settleReadback} from '../public/engine.js';

test('failed playback does not acknowledge an outstanding readback', () => {
  const state = {needsReadback:true};
  assert.equal(settleReadback(state, true, false).needsReadback, true);
  assert.equal(settleReadback(state, true, true).needsReadback, false);
});
test('a reply unrelated to readback does not change pending readback', () => {
  const state = {needsReadback:true};
  assert.equal(settleReadback(state, false, true).needsReadback, true);
});
