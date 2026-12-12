import { withCustomerField } from './customer-orders.js';

// The page has three moments where the device copy must agree with storage: a
// save writes it, a reload rebuilds it, and a typed name or note compares with
// it. Each moment is one function here, so the wiring can be tested without a
// browser. The copy store is passed in; this module keeps no state of its own.

// The record a save writes to the copy. A customer order is the whole record;
// a restock draft has no name or note.
export function savedCopy({mode, state, customer = null}) {
	return mode === 'customer'
		? {rows: state.rows, name: customer?.name ?? '', note: customer?.note ?? ''}
		: {rows: state.rows};
}

// Rebuild every copy from the records just read from storage. A record that was
// not on the device stays without a copy, so its badge cannot claim a save.
export function seedCopies(copies, {restockSaved, restockState, customers = []}) {
	if (restockSaved) copies.written('restock', savedCopy({mode: 'restock', state: restockState}));
	for (const order of customers)
		copies.written(order.uid, savedCopy({mode: 'customer', state: order.state, customer: order}));
	return copies;
}

// A typed name or note follows the same rule as a spoken one: compare the whole
// record with the copy saved for that record, not with a copy of another key.
export function editCustomerField(copies, order, field, value) {
	return withCustomerField(order, field, value, copies.read(order.uid));
}

// Finding 97, Option A as a pure decision so it is testable without a browser.
// A cross-tab change to the customer key (a null key means the whole storage
// was cleared) may rebuild this tab's device copies only when this tab has no
// unsaved work and nothing is in flight. With unsaved work the caller shows
// one honest line and touches nothing; other keys are ignored.
export function storageRefreshPlan({key, customerKey, busy, recording, unsaved}) {
	if (key !== null && key !== customerKey) return 'ignore';
	if (busy || recording || unsaved) return 'notify';
	return 'rebuild';
}
