// Observations inbox (T31, OD-K): shop-item words heard but not yet in the
// catalog, kept when a catalog-add offer is declined. Bounded, deduplicated,
// shop-item words only — never customer names, notes, or audio. Cleared by
// Delete-all alongside the draft storage keys. One key, one module, beside
// the other storage modules.

const KEY = "bol-ke-mangao-observations-v1";
export const OBSERVATIONS_LIMIT = 20;

export function readObservations(storage) {
	try {
		const raw = storage.getItem(KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed.filter((w) => typeof w === "string") : [];
	} catch {
		return [];
	}
}

export function recordObservation(storage, word) {
	const clean = String(word || "").trim().toLowerCase();
	if (!clean) return readObservations(storage);
	const next = [clean, ...readObservations(storage).filter((w) => w !== clean)].slice(0, OBSERVATIONS_LIMIT);
	try {
		storage.setItem(KEY, JSON.stringify(next));
	} catch { /* storage unavailable: the inbox is best-effort, never blocking */ }
	return next;
}

export function clearObservations(storage) {
	try {
		storage.removeItem(KEY);
	} catch { /* best-effort, same rationale as recordObservation */ }
}
