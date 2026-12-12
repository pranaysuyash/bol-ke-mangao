import {test} from 'node:test';
import assert from 'node:assert/strict';
import {acknowledgeReadback, settleReadback} from '../public/engine.js';

test('failed playback does not acknowledge an outstanding readback', () => {
  const state = {needsReadback:true};
  assert.equal(settleReadback(state, true, false).needsReadback, true);
  assert.equal(settleReadback(state, true, true).needsReadback, false);
});
test('a stop is a reply that was not played, so the review stays open', () => {
  const state = {needsReadback:true};
  const stopped = settleReadback(state, true, false);
  assert.equal(stopped.needsReadback, true, 'the user did not hear the change');
  assert.equal(acknowledgeReadback(stopped).needsReadback, false, 'the on-screen review still closes it');
});
test('a reply unrelated to readback does not change pending readback', () => {
  const state = {needsReadback:true};
  assert.equal(settleReadback(state, false, true).needsReadback, true);
});
