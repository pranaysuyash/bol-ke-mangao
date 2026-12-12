// The device copy is the record this browser last read from or wrote to storage:
// the rows, and for a customer order the name and note too. It is a fact about
// storage, not about the draft, so it is kept here and passed into the engine as
// an argument. It never enters the draft state, where every spread would carry
// it and every reader could change it.
//
// One key per record: the restock draft uses "restock", a customer order uses
// its uid. A missing entry means this tab has no copy to compare with.
const clone = (copy) => copy ? {
	...copy,
	rows: copy.rows.map((row) => ({ ...row })),
} : null;
export function createDeviceCopies() {
	const copies = new Map();
	return {
		// Return a clone, so no caller can move the copy that the badge compares.
		read: (key) => clone(copies.get(key)),
		// Store a clone of the record, for the same reason.
		written: (key, record) => {
			copies.set(key, clone({ ...record, rows: record.rows || [] }));
		},
		// Used when the record leaves the device (delete, delete-all).
		forget: (key) => {
			copies.delete(key);
		},
		clear: () => {
			copies.clear();
		},
	};
}
