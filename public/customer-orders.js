import { initialState, validateSaved } from './engine.js';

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
  // Do not silently consume a separate order instruction as part of metadata.
  const product = /(?:^|[^\p{L}\p{M}])(?:chai|tea|chini|cheeni|sugar|shakkar|चाय|चीनी|शक्कर)(?=$|[^\p{L}\p{M}])/iu;
  const pack = /(?:^|[^\p{L}\p{M}])(?:packet|packets|pack|gram|grams|kilo|kg|पैकेट|ग्राम|किलो)(?=$|[^\p{L}\p{M}])/iu;
  const quantityAndItem = /(?:^|[^\p{L}\p{M}\p{N}])(?:\p{N}+|ek|do|teen|char|chaar|panch|paanch|एक|दो|तीन|चार|पांच|पाँच)\s+(?:packet|packets|पैकेट)\s+[\p{L}\p{M}]+/iu;
  if ((product.test(text) && pack.test(text)) || quantityAndItem.test(text)) return {error:true};
  let remainder = text.slice(match.index + match[0].length).replace(/^\s*(?:(?:is|hai|है)\s+|[:：-]\s*)?/iu, '');
  let end = remainder.search(/[।.!?\n]/u);
  const comma = remainder.indexOf(',');
  if (comma >= 0 && (end < 0 || comma < end)) {
    const afterComma = remainder.slice(comma + 1);
    // A comma in an open-ended note may be part of the note itself.
    if (field === 'note' && !/^\s*(?:धन्यवाद|शुक्रिया|ठीक है|थैंक यू|thanks|thank you|okay|अच्छा)(?:[।.!?]|$)/iu.test(afterComma.trim())) return { error: true };
    end = comma;
  }
  // If there is surrounding speech but no end boundary, we cannot separate it safely.
  if (prefix && end < 0) return { error: true };
  if (end >= 0) remainder = remainder.slice(0, end + (field === 'note' && ![',', '\n'].includes(remainder[end]) ? 1 : 0));
  const value = remainder.trim();
  if (!value || value.length > (field === 'name' ? 80 : 200) || (field === 'name' && value.split(/\s+/).length > 4)) return { error: true };
  return { field, value };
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
export function serializeCustomerOrders(records) {
  return JSON.stringify(records.map(({ uid, state, name, note }) => ({ uid, id: 'customer-draft', rows: state.rows, name, note })));
}
