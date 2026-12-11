import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clearRestock, readRestock, writeRestock} from '../public/restock-storage.js';

function storage(initial = null) {
  let value = initial;
  return {getItem() {return value;}, setItem(_key, next) {value = next;}, removeItem() {value = null;}, get value() {return value;}};
}
const valid = JSON.stringify({id: 'sharma-draft', rows: []});
test('invalid saved restock data remains untouched', () => {
  const store = storage('{broken');
  assert.throws(() => readRestock(store));
  assert.equal(store.value, '{broken');
});
test('stale restock snapshot cannot overwrite another tab', () => {
  const store = storage(valid);
  const loaded = readRestock(store);
  store.setItem('key', 'different');
  assert.throws(() => writeRestock(store, loaded.snapshot, loaded.state));
  assert.equal(store.value, 'different');
});
test('clearing restock storage removes the saved draft only on request', () => {
  const store = storage(valid);
  assert.equal(store.value, valid);
  clearRestock(store);
  assert.equal(store.value, null);
  assert.deepEqual(readRestock(store).state.rows, []);
});

test('valid restock draft saves and restores', () => {
  const store = storage();
  const loaded = readRestock(store);
  const next = writeRestock(store, loaded.snapshot, loaded.state);
  assert.equal(store.value, next);
  assert.deepEqual(readRestock(store).state.rows, []);
});
