import { initialState, recordMatches, validateSaved } from './engine.js';
import { restockKey, writeRestock } from './restock-storage.js';

// Finding 135: the two-key import cannot commit atomically, so the whole
// write-and-rollback sequence lives in one testable place instead of inside
// app.js's DOM flow. Snapshots are the values this tab last read; any drift
// refuses before the first write. On a write failure the previous bytes of
// both keys are restored; if that restore itself fails, the thrown error
// carries rolledBack = false so the caller can say the state is
// half-imported and a reload is required.
export function applySavedDraftImport(storage, keys, parsed, snapshots = {}) {
	const prevCustomers = storage.getItem(keys.customer);
	const prevRestock = storage.getItem(restockKey);
	try {
		if (storage.getItem(keys.customer) !== snapshots.customers)
			throw new Error('Customer storage changed or is unavailable');
		storage.setItem(keys.customer, serializeCustomerOrders(parsed.customers));
		if (parsed.restock) writeRestock(storage, snapshots.restock, initialState(parsed.restock));
	} catch (error) {
		try {
			if (prevCustomers === null) storage.removeItem(keys.customer);
			else storage.setItem(keys.customer, prevCustomers);
			if (prevRestock === null) storage.removeItem(restockKey);
			else storage.setItem(restockKey, prevRestock);
			error.rolledBack = true;
		} catch {
			error.rolledBack = false;
		}
		throw error;
	}
}

// Metadata commands are intentionally explicit; arbitrary item speech stays with the order parser.
export function parseCustomerDetails(input) {
  const text = String(input || '').trim();
  // Explicit markers only; the Unicode boundary prevents matching inside words.
  const marker = /(?<![\p{L}\p{N}])(?:customer(?:\s+(?:ka|kaa))?\s+(?:name|naam)|grahak(?:\s+(?:ka|kaa))?\s+(?:name|naam)|(?:ग्राहक|कस्टमर)\s*(?:का\s*)?नाम|name|naam|नाम|note|not|नोट)(?=$|[\s:：-]|(?<=नोट))/giu;
  const matches = [...text.matchAll(marker)];
  if (!matches.length) return null;
  if (matches.length !== 1) return { error: true };
  const match = matches[0];
  const field = /^(?:note|not|नोट)$/iu.test(match[0]) ? 'note' : 'name';
  const prefix = text.slice(0, match.index).trim();
  // English negation must not be treated as a Hindi note command.
  if (/^not$/iu.test(match[0]) && /\b(?:do|does|did|is|are|will|can|should|could|would)\s*$/iu.test(prefix)) return null;
  // Finding 176: a bare spoken negation fragment ("not now", "not today",
  // "not here") is not note content. Only the literal marker "not" takes
  // this path, so "note now" keeps working as a real note.
  if (/^not$/iu.test(match[0]) && /^(?:now|today|here)\b[\s.,।!?]*$/iu.test(text.slice(match.index + match[0].length).trim())) return null;
  // Do not silently consume a separate order instruction as part of metadata.
  const product = /(?:^|[^\p{L}\p{M}])(?:chai|tea|chini|cheeni|sugar|shakkar|चाय|चीनी|शक्कर)(?=$|[^\p{L}\p{M}])/iu;
  const pack = /(?:^|[^\p{L}\p{M}])(?:packet|packets|pack|gram|grams|kilo|kg|पैकेट|ग्राम|किलो)(?=$|[^\p{L}\p{M}])/iu;
  const quantityAndItem = /(?:^|[^\p{L}\p{M}\p{N}])(?:\p{N}+|ek|do|teen|char|chaar|panch|paanch|एक|दो|तीन|चार|पांच|पाँच)\s+(?:packet|packets|पैकेट)\s+[\p{L}\p{M}]+/iu;
  if ((product.test(text) && pack.test(text)) || quantityAndItem.test(text)) return {error:true};
  let remainder = text.slice(match.index + match[0].length).replace(/^\s*(?:(?:is|hai|है|karo|kar\s+do)\s+|[:：-]\s*)?/iu, '');
  let end = remainder.search(/[।.!?\n]/u);
  const comma = remainder.indexOf(',');
  let truncated = null;
  if (comma >= 0 && (end < 0 || comma < end)) {
    const afterComma = remainder.slice(comma + 1);
    if (field === 'name' && afterComma.trim() && !/^(?:धन्यवाद|शुक्रिया|ठीक है|थैंक यू|thanks|thank you|okay|अच्छा|dhanyavaad|dhanyavad|shukriya|shukria)(?:[।.!?]|$)/iu.test(afterComma.trim())) truncated = afterComma.trim();
    // A comma in an open-ended note may be part of the note itself.
    if (field === 'note' && !/^\s*(?:धन्यवाद|शुक्रिया|ठीक है|थैंक यू|thanks|thank you|okay|अच्छा|dhanyavaad|dhanyavad|shukriya|shukria)(?:[।.!?]|$)/iu.test(afterComma.trim())) return { error: true };
    end = comma;
  }
  // If there is surrounding speech but no end boundary, we cannot separate it safely.
  if (prefix && end < 0) return { error: true };
  if (end >= 0) remainder = remainder.slice(0, end + (field === 'note' && ![',', '\n'].includes(remainder[end]) ? 1 : 0));
  const value = remainder.trim();
  if (!value || value.length > (field === 'name' ? 80 : 200) || (field === 'name' && value.split(/\s+/).length > 4)) return { error: true };
  return { field, value, ...(truncated ? { truncated } : {}) };
}

// Applies one parsed metadata command to a customer order. A rejected or
// ambiguous transcript, or a draft with an open clarification, changes nothing.
// One rule for a typed or a spoken name and note: change the field, then compare
// the whole record with the device copy. A revert to the stored value puts the
// saved word back without a save.
export function withCustomerField(order, field, value, copy = null) {
  if (field !== 'name' && field !== 'note') return order;
  const next = { ...order, [field]: value };
  return { ...next, state: { ...next.state, saved: recordMatches(next.state.rows, next, copy) } };
}
export function applyCustomerDetails(order, details, copy = null) {
  if (!details || details.error || order.state.pending) return order;
  return withCustomerField(order, details.field, details.value, copy);
}

function validRecord(raw) {
  const value = validateSaved(raw, 'customer-draft');
  if (!value || typeof raw.uid !== 'string' || !raw.uid || raw.uid.length > 100 ||
      typeof raw.name !== 'string' || raw.name.length > 80 || typeof raw.note !== 'string' || raw.note.length > 200) return null;
  return { uid: raw.uid, state: initialState(value, 'customer'), name: raw.name, note: raw.note };
}
export function readCustomerOrders(stored, legacy) {
  if (stored !== null) {
    const data = JSON.parse(stored);
    if (!Array.isArray(data)) throw new Error('Customer order storage is invalid');
    const records = data.map(validRecord);
    if (records.some(x => !x) || new Set(records.map(x => x.uid)).size !== records.length) throw new Error('Customer order storage is invalid');
    return records;
  }
  if (legacy === null) return [];
  const raw = JSON.parse(legacy);
  const record = validRecord({ ...raw, uid: 'legacy-customer-draft', name: raw.name ?? '', note: raw.note ?? '' });
  if (!record) throw new Error('Previous customer draft is invalid');
  return [record];
}
// One validation path for a user-carried export file (finding 114): the
// customers go through readCustomerOrders and the restock draft through
// validateSaved, so an imported file can hold nothing storage could not.
// Throws on any malformed, foreign, or partially invalid file — the caller
// writes nothing in that case.
export function parseSavedDraftExport(text) {
  const data = JSON.parse(text);
  if (!data || data.app !== 'bol-ke-mangao' || data.version !== 1 || !Array.isArray(data.customers))
    throw new Error('Not a Bol Ke Mangao saved-drafts file');
  if (data.customers.length > 2000)
    throw new Error('Saved-drafts file holds too many customer orders');
  const customers = readCustomerOrders(JSON.stringify(data.customers), null);
  let restock = null;
  if (data.restock !== null && data.restock !== undefined) {
    restock = validateSaved(data.restock);
    if (!restock) throw new Error('Saved restock draft in file is invalid');
  }
  return {customers, restock};
}

export function serializeCustomerOrders(records) {
  return JSON.stringify(records.map(({ uid, state, name, note }) => ({ uid, id: 'customer-draft', rows: state.rows, name, note })));
}

// Reads both keys once at startup. A legacy draft is copied to the current key
// before the legacy key is removed, so the customer name and note stop living on
// the device under two names. If the copy cannot be written, the records are
// still returned and the legacy key stays, so nothing is lost.
// Per-record deletion and restore. The uid is the identity; row order is kept.
export function removeCustomerOrder(records, uid) {
  return records.filter((record) => record.uid !== uid);
}

// Keeps the record in its list position when one field changes, so the selected
// order and the list entry stay the same order.
export function replaceCustomerOrder(records, updated) {
  const index = records.findIndex((record) => record.uid === updated.uid);
  if (index < 0) return records;
  const next = records.slice();
  next[index] = updated;
  return next;
}

export function restoreCustomerOrder(records, record) {
  if (records.some((existing) => existing.uid === record.uid)) return records;
  return [...records, record];
}

// Removes both keys that can hold a customer draft. The caller owns the lock and
// the restock key; this function deliberately touches only customer storage.
export function clearCustomerStorage(storage, keys) {
  storage.removeItem(keys.customer);
  storage.removeItem(keys.legacy);
}

export function readCustomerStorage(storage, keys) {
  const stored = storage.getItem(keys.customer);
  const legacy = storage.getItem(keys.legacy);
  const records = readCustomerOrders(stored, legacy);
  if (stored !== null) {
    if (legacy !== null) storage.removeItem(keys.legacy);
    return {records, snapshot: stored};
  }
  if (legacy === null) return {records, snapshot: null};
  const snapshot = serializeCustomerOrders(records);
  try {
    storage.setItem(keys.customer, snapshot);
    storage.removeItem(keys.legacy);
  } catch {
    return {records, snapshot: null};
  }
  return {records, snapshot};
}
