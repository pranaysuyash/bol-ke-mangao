import {test} from 'node:test';
import assert from 'node:assert/strict';
import {withDraftLock} from '../public/draft-lock.js';

test('two current tabs serialize snapshot check and write; stale save is rejected', async () => {
  let queue = Promise.resolve(), stored = 'original';
  const locks = {request(_name, fn) { const next = queue.then(fn); queue = next.catch(() => {}); return next; }};
  const save = value => withDraftLock(locks, () => {
    if (stored !== 'original') throw new Error('stale');
    stored = value;
  });
  const results = await Promise.allSettled([save('first'), save('second')]);
  assert.deepEqual(results.map(r => r.status), ['fulfilled', 'rejected']);
  assert.equal(stored, 'first');
});

test('missing Web Locks preserves saving and exposes reduced coordination', async () => {
  const result = await withDraftLock(undefined, () => 42);
  assert.deepEqual(result, {value:42, coordinated:false});
});
