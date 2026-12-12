import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyCustomerDetails, clearCustomerStorage, parseCustomerDetails, parseSavedDraftExport, readCustomerOrders, readCustomerStorage, removeCustomerOrder, replaceCustomerOrder, restoreCustomerOrder, serializeCustomerOrders, withCustomerField } from '../public/customer-orders.js';
import { initialState } from '../public/engine.js';
import { noisyTranscripts } from './fixtures/customer-metadata.js';
const legacy = JSON.stringify({ id: 'customer-draft', rows: [{id:'chai-100',name:'chai',pack:100,unit:'g',quantity:2}], name:'Anita', note:'Tomorrow' });
test('migrates legacy once, preserves details and stores separate customers', () => {
  const orders = readCustomerOrders(null, legacy);
  assert.equal(orders[0].name, 'Anita');
  const second = {...orders[0], uid:'second', name:'Ravi', note:'Evening'};
  const saved = serializeCustomerOrders([...orders, second]);
  const reloaded = readCustomerOrders(saved, legacy);
  assert.deepEqual(reloaded.map(x => x.name), ['Anita', 'Ravi']);
  assert.equal(reloaded[0].state.rows[0].quantity, 2);
  assert.equal(readCustomerOrders('[]', legacy).length, 0);
});
function fakeStorage(values) {
  const store = new Map(Object.entries(values));
  return {
    getItem: key => store.has(key) ? store.get(key) : null,
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: key => store.delete(key),
    has: key => store.has(key),
  };
}
const storageKeys = {customer: 'orders', legacy: 'old-draft'};

test('reading storage migrates the legacy draft once and removes the stale key', () => {
  const storage = fakeStorage({'old-draft': legacy});
  const {records, snapshot} = readCustomerStorage(storage, storageKeys);
  assert.equal(records[0].name, 'Anita');
  assert.equal(storage.has('old-draft'), false);
  assert.equal(storage.getItem('orders'), snapshot);
  assert.equal(readCustomerOrders(snapshot, null)[0].state.rows[0].quantity, 2);
});

test('a stored copy wins and the legacy key is removed', () => {
  const stored = serializeCustomerOrders([{...readCustomerOrders(null, legacy)[0], name: 'Ravi'}]);
  const storage = fakeStorage({orders: stored, 'old-draft': legacy});
  assert.deepEqual(readCustomerStorage(storage, storageKeys).records.map(x => x.name), ['Ravi']);
  assert.equal(storage.has('old-draft'), false);
});

test('a failed migration keeps the legacy key and still returns the draft', () => {
  const storage = fakeStorage({'old-draft': legacy});
  storage.setItem = () => { throw new Error('quota'); };
  const {records, snapshot} = readCustomerStorage(storage, storageKeys);
  assert.equal(records[0].name, 'Anita');
  assert.equal(snapshot, null);
  assert.equal(storage.has('old-draft'), true);
});

test('deleting one order keeps the others and ignores an unknown id', () => {
  const records = [{uid: 'a'}, {uid: 'b'}];
  assert.deepEqual(removeCustomerOrder(records, 'a').map(x => x.uid), ['b']);
  assert.deepEqual(removeCustomerOrder(records, 'missing').map(x => x.uid), ['a', 'b']);
  assert.deepEqual(records.map(x => x.uid), ['a', 'b'], 'input must not be mutated');
});

test('a metadata update replaces the order in place and keeps the list order', () => {
  const first = {uid: 'a', name: '', note: ''};
  const second = {uid: 'b', name: '', note: ''};
  const updated = {...first, name: 'Anita'};
  const next = replaceCustomerOrder([first, second], updated);
  assert.deepEqual(next.map(x => x.uid), ['a', 'b']);
  assert.equal(next[0], updated);
  assert.equal(next.includes(first), false);
  assert.equal(replaceCustomerOrder(next, {uid: 'missing'}), next);
});

test('undo restores the removed order once and keeps orders saved meanwhile', () => {
  const removed = {uid: 'a'};
  const after = [{uid: 'b'}, {uid: 'c'}];
  const restored = restoreCustomerOrder(after, removed);
  assert.deepEqual(restored.map(x => x.uid), ['b', 'c', 'a']);
  assert.equal(restoreCustomerOrder(restored, removed), restored, 'a second undo must not duplicate');
});

test('delete-then-undo keeps a newer order and merges the stored list once', () => {
  const storage = fakeStorage({});
  const first = readCustomerOrders(null, legacy)[0];
  storage.setItem('orders', serializeCustomerOrders([first]));
  const loaded = readCustomerStorage(storage, storageKeys);
  const removed = removeCustomerOrder(loaded.records, first.uid);
  storage.setItem('orders', serializeCustomerOrders(removed));
  const second = {...first, uid: 'second', name: 'Ravi'};
  const withNewer = [...readCustomerOrders(storage.getItem('orders'), null), second];
  storage.setItem('orders', serializeCustomerOrders(withNewer));
  const undone = restoreCustomerOrder(readCustomerOrders(storage.getItem('orders'), null), first);
  assert.deepEqual(undone.map(x => x.name), ['Ravi', 'Anita']);
  assert.equal(new Set(undone.map(x => x.uid)).size, 2);
});

test('clearing customer storage removes both keys and nothing else', () => {
  const storage = fakeStorage({orders: '[]', 'old-draft': '{}', unrelated: 'keep'});
  clearCustomerStorage(storage, storageKeys);
  assert.equal(storage.has('orders'), false);
  assert.equal(storage.has('old-draft'), false);
  assert.equal(storage.getItem('unrelated'), 'keep');
});

test('invalid collection or duplicate ids cannot be silently overwritten', () => {
  assert.throws(() => readCustomerOrders('{', legacy));
  const record = readCustomerOrders(null, legacy)[0];
  assert.throws(() => readCustomerOrders(serializeCustomerOrders([record,record]), legacy));
});
test('explicit customer details in Hindi or Hinglish preserve spoken text', () => {
  assert.deepEqual(parseCustomerDetails('customer ka naam Anita'), {field:'name',value:'Anita'});
  assert.deepEqual(parseCustomerDetails('ग्राहक का नाम अनीता।'), {field:'name',value:'अनीता'});
  assert.deepEqual(parseCustomerDetails('नोट कल सुबह लेना है।'), {field:'note',value:'कल सुबह लेना है।'});
  assert.deepEqual(parseCustomerDetails('note kal subah lena hai'), {field:'note',value:'kal subah lena hai'});
  assert.equal(parseCustomerDetails('chai 100 gram ke do packet'), null);
  assert.deepEqual(parseCustomerDetails('name ' + 'x'.repeat(81)), {error:true});
});
test('finding 176: a bare negative fragment is not a note (red before the guard)', () => {
  // Spoken English negation ("not now", "not today", "not here") must not
  // capture a junk note with a confident confirmation.
  assert.equal(parseCustomerDetails('not now'), null);
  assert.equal(parseCustomerDetails('not today'), null);
  assert.equal(parseCustomerDetails('not here'), null);
  // The real note markers keep working, including a genuine "note now".
  assert.deepEqual(parseCustomerDetails('note now'), {field:'note',value:'now'});
  assert.deepEqual(parseCustomerDetails('note kal subah lena hai'), {field:'note',value:'kal subah lena hai'});
});

test('extracts a single explicit customer command from surrounding sentences', () => {
  assert.deepEqual(parseCustomerDetails('ठीक है। ग्राहक का नाम अनीता। अच्छा।'), {field:'name',value:'अनीता'});
  assert.deepEqual(parseCustomerDetails('हाँ, अच्छा। नोट कल सुबह लेना है। ठीक है।'), {field:'note',value:'कल सुबह लेना है।'});
  assert.deepEqual(parseCustomerDetails('Okay. Customer ka naam Ravi. Thank you.'), {field:'name',value:'Ravi'});
});
test('rejects multiple commands and unbounded background speech rather than guessing', () => {
  assert.deepEqual(parseCustomerDetails('ग्राहक का नाम अनीता। ग्राहक का नाम रवि।'), {error:true});
  assert.deepEqual(parseCustomerDetails('customer ka naam Anita. note kal lena hai.'), {error:true});
  assert.deepEqual(parseCustomerDetails('ठीक है ग्राहक का नाम अनीता और कुछ सामान चाहिए'), {error:true});
  assert.deepEqual(parseCustomerDetails('hello note kal subah lena hai aur kuch bhi'), {error:true});
  assert.deepEqual(parseCustomerDetails('note kal subah lena hai aur chai 100 gram 4 packet'), {error:true});
  assert.deepEqual(parseCustomerDetails('नोट कल सुबह आना और चाय के चार पैकेट लिखो'), {error:true});
  assert.deepEqual(parseCustomerDetails('note kal subah aur 3 packet namak'), {error:true});
  assert.deepEqual(parseCustomerDetails('नोट तीन पैकेट नमक चाहिए'), {error:true});
  assert.equal(parseCustomerDetails('do not add chai.'), null);
  assert.equal(parseCustomerDetails('do not save.'), null);
});

test('a noisy transcript with two candidate commands is rejected without mutating the order', () => {
  for (const text of noisyTranscripts) {
    const order = { uid: 'fixture', state: initialState({id: 'customer-draft', rows: []}, 'customer'), name: 'Anita', note: 'Tomorrow' };
    assert.deepEqual(parseCustomerDetails(text), {error: true}, text);
    assert.equal(applyCustomerDetails(order, parseCustomerDetails(text)), order, text);
  }
});

test('a typed name change and a revert follow the device copy', () => {
  const row = {id: 'chai-100', name: 'chai', pack: 100, unit: 'g', quantity: 4};
  const copy = {rows: [row], name: 'Anita', note: ''};
  const order = {uid: 'one', name: 'Anita', note: '', state: initialState({id: 'customer-draft', rows: [row]}, 'customer')};
  const changed = withCustomerField(order, 'name', 'Ravi', copy);
  assert.equal(changed.state.saved, false, 'a different name is not saved');
  const reverted = withCustomerField(changed, 'name', 'Anita', copy);
  assert.equal(reverted.state.saved, true, 'the stored name needs no new save');
  assert.equal(withCustomerField(reverted, 'note', 'Evening', copy).state.saved, false, 'a different note is not saved');
});

test('a name change marks the record unsaved and keeps the draft free of storage state', () => {
  const row = {id: 'chai-100', name: 'chai', pack: 100, unit: 'g', quantity: 4};
  const order = {uid: 'one', name: 'Anita', note: '', state: initialState({id: 'customer-draft', rows: [row]}, 'customer')};
  assert.equal(order.state.saved, true);
  const renamed = applyCustomerDetails(order, {field: 'name', value: 'Ravi'});
  assert.equal(renamed.state.saved, false);
  assert.equal('savedRows' in renamed.state, false, 'the device copy belongs to the storage layer');
});

test('one confirmed metadata command changes only the named field', () => {
  const order = { uid: 'fixture', state: initialState({id: 'customer-draft', rows: []}, 'customer'), name: '', note: '' };
  const named = applyCustomerDetails(order, parseCustomerDetails('customer ka naam Ravi'));
  assert.equal(named.name, 'Ravi');
  assert.equal(named.note, '');
  assert.equal(named.state.saved, false);
  const pending = {...order, state: {...order.state, pending: {kind: 'choose-pack'}}};
  assert.equal(applyCustomerDetails(pending, {field: 'name', value: 'Ravi'}), pending);
});

test('excludes trailing speech separated by a comma', () => {
  assert.deepEqual(parseCustomerDetails('ठीक है, ग्राहक का नाम अनीता, धन्यवाद।'), {field:'name',value:'अनीता'});
  assert.deepEqual(parseCustomerDetails('हाँ, नोट कल सुबह लेना है, धन्यवाद।'), {field:'note',value:'कल सुबह लेना है'});
  assert.deepEqual(parseCustomerDetails('नोट कल आना, पैसे लाना।'), {error:true});
});

test("saved-draft export parses through the one customer validation path", () => {
  const records = [{uid: "u1", name: "Anita", note: "kal subah", state: initialState({id: "customer-draft", rows: [{id: "chai-100", name: "chai", pack: 100, unit: "g", quantity: 4}]}, "customer")}];
  const text = JSON.stringify({app: "bol-ke-mangao", version: 1, customers: JSON.parse(serializeCustomerOrders(records)), restock: {id: "sharma-draft", rows: []}});
  const parsed = parseSavedDraftExport(text);
  assert.equal(parsed.customers.length, 1);
  assert.equal(parsed.customers[0].name, "Anita");
  assert.equal(parsed.restock.rows.length, 0);
});

test("saved-draft export rejects malformed and foreign files without partial data", () => {
  assert.throws(() => parseSavedDraftExport("not json"));
  assert.throws(() => parseSavedDraftExport(JSON.stringify({app: "other", version: 1, customers: [], restock: {id: "sharma-draft", rows: []}})));
  assert.throws(() => parseSavedDraftExport(JSON.stringify({app: "bol-ke-mangao", version: 1, customers: [{uid: "u", name: 5, note: "", rows: []}], restock: {id: "sharma-draft", rows: []}})));
});

test("saved-draft export rejects wrong version, missing restock key misuse, duplicate uids, and oversized lists", () => {
  const base = {app: "bol-ke-mangao", version: 1, customers: [], restock: null};
  assert.throws(() => parseSavedDraftExport(JSON.stringify({...base, version: 2})));
  assert.equal(parseSavedDraftExport(JSON.stringify(base)).restock, null, "explicit null restock parses as null");
  assert.throws(() => parseSavedDraftExport(JSON.stringify({...base, restock: {id: "wrong", rows: []}})));
  const dup = {uid: "same", id: "customer-draft", rows: [], name: "", note: ""};
  assert.throws(() => parseSavedDraftExport(JSON.stringify({...base, customers: [dup, dup]})));
  const many = Array.from({length: 2001}, (_, i) => ({uid: `u${i}`, id: "customer-draft", rows: [], name: "", note: ""}));
  assert.throws(() => parseSavedDraftExport(JSON.stringify({...base, customers: many})));
});

test('note command strips a spoken "karo" so the note itself stays clean', () => {
  assert.deepEqual(parseCustomerDetails('note karo kal subah lena hai'), {field: 'note', value: 'kal subah lena hai'});
});

// Finding 135: the two-key import cannot commit atomically, so the whole
// write-and-rollback sequence lives in one testable place. A restock-write
// failure must roll the customer key back; a rollback failure must be
// reported as rolledBack=false so the caller can say the state is
// half-imported; a snapshot mismatch refuses before any write at all.
import { applySavedDraftImport } from "../public/customer-orders.js";
import { initialState as coInitialState } from "../public/engine.js";
import { restockKey } from "../public/restock-storage.js";
const KEYS = { customer: "bol-ke-mangao-customer-orders", legacy: "bol-ke-mangao-customer-draft" };

const validRestock = { id: "sharma-draft", rows: [{ id: "chai-100", name: "chai", pack: 100, unit: "g", quantity: 4 }] };
// parsed.customers is the in-memory record shape (parseSavedDraftExport ->
// readCustomerOrders -> validRecord), not the flat stored shape.
const parsedImport = {
	customers: [{ uid: "u-imp", state: coInitialState({ id: "customer-draft", rows: [] }, "customer"), name: "Anita", note: "" }],
	restock: validRestock,
};

function mockStorage({ failOn = null } = {}) {
	const map = new Map();
	return {
		map,
		getItem: (k) => (map.has(k) ? map.get(k) : null),
		setItem: (k, v) => {
			if (failOn && k === failOn) throw new Error("QuotaExceededError");
			map.set(k, String(v));
		},
		removeItem: (k) => map.delete(k),
	};
}

test("applySavedDraftImport writes both keys on success (finding 135)", () => {
	const storage = mockStorage();
	storage.setItem("bol-ke-mangao-customer-orders", "[]");
	assert.doesNotThrow(() => applySavedDraftImport(storage, KEYS, parsedImport, { customers: "[]", restock: null }));
	assert.ok(storage.map.get("bol-ke-mangao-customer-orders").includes("Anita"));
	assert.ok(storage.map.get("bol-ke-mangao-draft").includes("chai-100"));
});

test("a restock-write failure rolls the customer key back (finding 135)", () => {
	const storage = mockStorage({ failOn: "bol-ke-mangao-draft" });
	storage.setItem("bol-ke-mangao-customer-orders", "[]");
	let caught;
	try {
		applySavedDraftImport(storage, KEYS, parsedImport, { customers: "[]", restock: null });
	} catch (error) { caught = error; }
	assert.ok(caught, "the import throws");
	assert.equal(caught.rolledBack, true, "the rollback succeeded");
	assert.equal(storage.map.get("bol-ke-mangao-customer-orders"), "[]", "customer key restored to its previous bytes");
	assert.equal(storage.map.get("bol-ke-mangao-draft"), undefined, "restock key untouched");
});

test("a rollback failure reports rolledBack=false (finding 135)", () => {
	const storage = mockStorage({ failOn: "bol-ke-mangao-draft" });
	const restoreFails = new Proxy(storage, {
		get(target, prop) {
			if (prop === "setItem")
				return (k, v) => {
					if (k === "bol-ke-mangao-draft") throw new Error("QuotaExceededError");
					// The import writes the customer key first; the ROLLBACK write
					// of the same key must also fail to exercise the double failure.
					if (k === "bol-ke-mangao-customer-orders") {
						if (!target.map.has("bol-ke-mangao-customer-orders")) return target.map.set(k, String(v));
						throw new Error("QuotaExceededError");
					}
					return target.setItem(k, v);
				};
			return target[prop];
		},
	});
	storage.setItem("bol-ke-mangao-customer-orders", "[]");
	let caught;
	try {
		applySavedDraftImport(restoreFails, KEYS, parsedImport, { customers: "[]", restock: null });
	} catch (error) { caught = error; }
	assert.ok(caught, "the import throws");
	assert.equal(caught.rolledBack, false, "the rollback itself failed — the caller must say so");
});

test("a snapshot mismatch refuses before any write (finding 135)", () => {
	const storage = mockStorage();
	storage.setItem("bol-ke-mangao-customer-orders", "changed-by-another-tab");
	assert.throws(() => applySavedDraftImport(storage, KEYS, parsedImport, { customers: "[]", restock: null }));
	assert.equal(storage.map.get("bol-ke-mangao-customer-orders"), "changed-by-another-tab", "nothing written");
	assert.equal(storage.map.get("bol-ke-mangao-draft"), undefined);
});

test("roman thanks tail is accepted on customer notes (finding 178)", () => {
	assert.deepEqual(parseCustomerDetails("note kal subah lena hai, dhanyavaad"), { field: "note", value: "kal subah lena hai" });
	assert.deepEqual(parseCustomerDetails("note kal subah lena hai, shukriya"), { field: "note", value: "kal subah lena hai" });
});

test("name comma truncation is reported, not silent (finding 177)", () => {
	assert.deepEqual(parseCustomerDetails('customer ka naam Anita, Sharma'), {field:'name', value:'Anita', truncated:'Sharma'});
	assert.deepEqual(parseCustomerDetails('customer ka naam Anita'), {field:'name', value:'Anita'});
});
