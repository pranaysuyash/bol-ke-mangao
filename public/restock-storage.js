import {initialState, validateSaved} from './engine.js';

export const restockKey = 'bol-ke-mangao-draft';
const key = restockKey;

// A malformed or unreadable saved draft must never be replaced by an empty one.
export function readRestock(storage) {
  const snapshot = storage.getItem(key);
  if (snapshot === null) return {snapshot, state: initialState()};
  const saved = validateSaved(JSON.parse(snapshot));
  if (!saved) throw new Error('Saved restock draft is invalid');
  return {snapshot, state: initialState(saved)};
}

// Used only by the explicit "delete all saved data" action. The caller owns
// the draft lock; a concurrent tab then fails its own snapshot check.
export function clearRestock(storage) {
  storage.removeItem(key);
}

// Detect an already observed change in another tab before writing.
export function writeRestock(storage, snapshot, state) {
  if (storage.getItem(key) !== snapshot) throw new Error('Restock draft changed in another tab');
  const saved = validateSaved({id: state.id, rows: state.rows});
  if (!saved) throw new Error('Restock draft is invalid');
  const serialized = JSON.stringify(saved);
  storage.setItem(key, serialized);
  return serialized;
}
