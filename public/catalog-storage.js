// Persistence for runtime-added catalog items (T30, OD-K): items added by
// voice during a session survive reloads. Seed items are code, not storage;
// only runtime additions and tombstones are written. Item names are shop
// vocabulary, not personal data. A malformed file never blocks startup —
// the seed catalog simply applies without the stored additions.
import { catalogItems, addCatalogItem, tombstoneCatalogItem, tombstonedNames } from "./catalog.js";

const KEY = "bol-ke-mangao-catalog-v1";
const SEED_NAMES = new Set(catalogItems.map((i) => i.name));

export function persistCatalog(storage) {
	const added = catalogItems.filter((i) => !SEED_NAMES.has(i.name));
	const payload = {
		added: added.map((i) => ({
			name: i.name,
			aliases: i.aliases || [],
			devanagari: i.devanagari || [],
			provenance: i.provenance,
			packs: i.packs,
		})),
		tombstoned: [...tombstonedNames()],
	};
	try {
		storage.setItem(KEY, JSON.stringify(payload));
		return true;
	} catch {
		return false;
	}
}

export function loadCatalog(storage) {
	let raw;
	try {
		raw = storage.getItem(KEY);
	} catch {
		return 0;
	}
	if (!raw) return 0;
	let loaded = 0;
	try {
		const data = JSON.parse(raw);
		for (const item of Array.isArray(data?.added) ? data.added : []) {
			try {
				addCatalogItem(item);
				loaded++;
			} catch { /* one bad entry never blocks the rest or startup */ }
		}
		for (const name of Array.isArray(data?.tombstoned) ? data.tombstoned : [])
			tombstoneCatalogItem(name);
	} catch {
		return loaded;
	}
	return loaded;
}
