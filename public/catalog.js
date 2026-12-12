// Catalog schema v2 (finding 158 / task T32, 12 Dec 2026).
//
// The authored source of truth is a list of grouped items: a name, its
// input aliases and Devanagari forms, its packs, and where it came from.
// The flat `catalog` rows the engine matches orders against are derived
// from that list once, in declaration order, and stay a live array:
// existing callers (and tests) may push a row and the engine sees it.
// Runtime growth goes through addCatalogItem() so grouped and flat forms
// can never drift; removal is a tombstone, never a row deletion — saved
// drafts bind catalog ids through validateSaved, and a tombstoned SKU
// must keep those drafts readable while no longer matching speech.

export const catalogItems = [
	{
		name: "chai",
		aliases: ["tea"],
		brands: ["tata", "lipton"],
		devanagari: ["चाय"],
		provenance: "seed:bol-ke-mangao-2026-11-30",
		packs: [
			{ id: "chai-100", pack: 100, unit: "g" },
			{ id: "chai-250", pack: 250, unit: "g" },
			{ id: "chai-500", pack: 500, unit: "g" },
			{ id: "chai-loose", pack: 100, unit: "g", kind: "loose", step: 50 },
		],
	},
	{
		name: "chini",
		aliases: ["cheeni", "sugar", "shakkar"],
		devanagari: ["चीनी", "शक्कर"],
		provenance: "seed:bol-ke-mangao-2026-11-30",
		packs: [
			{ id: "chini-1000", pack: 1000, unit: "g" },
			// Loose-by-weight (OD-A pick 3, owner-approved 12 Dec 2026):
			// quantity counts 500 g units; kind/step ride the row so saved
			// drafts validate against exactly this pack definition.
			{ id: "chini-loose", pack: 1000, unit: "g", kind: "loose", step: 500 },
		],
	},
	{
		name: "namak",
		aliases: ["salt"],
		brands: ["tata"],
		devanagari: ["नमक"],
		provenance: "seed:starter-2026-12-12-basket-research",
		packs: [
			{ id: "namak-1000", pack: 1000, unit: "g" },
			{ id: "namak-loose", pack: 1000, unit: "g", kind: "loose", step: 500 },
		],
	},
	// Basket-archetype seeds (owner-directed product-gaps batch,
	// 12 Dec 2026; classes from Market Round 2 basket research —
	// loose-kg staples, litre family packs, ₹ price-point packs).
	// Data only: tombstone-reversible, speech forms via catalog tests.
	{
		name: "atta",
		aliases: ["flour"],
		brands: ["aashirvaad"],
		devanagari: ["आटा"],
		provenance: "seed:owner-directed-2026-12-12-basket-archetypes",
		packs: [
			{ id: "atta-1000", pack: 1000, unit: "g" },
			{ id: "atta-loose", pack: 1000, unit: "g", kind: "loose", step: 500 },
		],
	},
	{
		name: "dal",
		aliases: ["daal"],
		brands: ["tata"],
		devanagari: ["दाल"],
		provenance: "seed:owner-directed-2026-12-12-basket-archetypes",
		packs: [
			{ id: "dal-500", pack: 500, unit: "g" },
			{ id: "dal-1000", pack: 1000, unit: "g" },
			{ id: "dal-loose", pack: 1000, unit: "g", kind: "loose", step: 500 },
		],
	},
	{
		name: "tel",
		aliases: ["oil"],
		brands: ["fortune"],
		devanagari: ["तेल"],
		provenance: "seed:owner-directed-2026-12-12-basket-archetypes",
		packs: [
			{ id: "tel-500ml", pack: 500, unit: "ml" },
			{ id: "tel-1000ml", pack: 1000, unit: "ml" },
		],
	},
	// Brand variants are their own catalog lines (owner correction
	// 12 Dec 2026): a shopkeeper ordering "Tata ki chai" is ordering
	// branded stock for a company beat — the brand is recorded intent,
	// never silently dropped. Seeded only for brands with evidence
	// (finding 166 examples); unknown brands still reject honestly.
	{
		name: "tata chai",
		aliases: ["tata tea", "tata ki chai"],
		devanagari: ["टाटा चाय"],
		provenance: "seed:owner-directed-2026-12-12-brand-recording",
		packs: [
			{ id: "tata-chai-100", pack: 100, unit: "g" },
			{ id: "tata-chai-250", pack: 250, unit: "g" },
			{ id: "tata-chai-500", pack: 500, unit: "g" },
		],
	},
	{
		name: "lipton chai",
		aliases: ["lipton tea", "lipton ki chai"],
		devanagari: ["लिप्टन चाय"],
		provenance: "seed:owner-directed-2026-12-12-brand-recording",
		packs: [
			{ id: "lipton-chai-100", pack: 100, unit: "g" },
			{ id: "lipton-chai-250", pack: 250, unit: "g" },
			{ id: "lipton-chai-500", pack: 500, unit: "g" },
		],
	},
	{
		name: "biscuit",
		aliases: [],
		brands: ["parle", "britannia"],
		devanagari: ["बिस्कुट"],
		provenance: "seed:owner-directed-2026-12-12-basket-archetypes",
		packs: [
			{ id: "biscuit-5rs", pack: 5, unit: "rs" },
			{ id: "biscuit-10rs", pack: 10, unit: "rs" },
		],
	},
	// More recorded brand lines (owner directive 12 Dec 2026 eve):
	// kirana restock is brand-beat ordering, so each seeded brand is
	// its own stock line. Data only — same variant mechanism as chai.
	{
		name: "tata namak",
		aliases: ["tata salt"],
		devanagari: ["टाटा नमक"],
		provenance: "seed:owner-directed-2026-12-12-brand-lines",
		packs: [{ id: "tata-namak-1000", pack: 1000, unit: "g" }],
	},
	{
		name: "aashirvaad atta",
		aliases: ["aashirvaad flour", "aashirvaad ki atta"],
		devanagari: ["आशिर्वाद आटा"],
		provenance: "seed:owner-directed-2026-12-12-brand-lines",
		packs: [
			{ id: "aashirvaad-atta-1000", pack: 1000, unit: "g" },
			{ id: "aashirvaad-atta-5000", pack: 5000, unit: "g" },
		],
	},
	{
		name: "tata dal",
		aliases: ["tata daal"],
		devanagari: ["टाटा दाल"],
		provenance: "seed:owner-directed-2026-12-12-brand-lines",
		packs: [
			{ id: "tata-dal-500", pack: 500, unit: "g" },
			{ id: "tata-dal-1000", pack: 1000, unit: "g" },
		],
	},
	{
		name: "fortune tel",
		aliases: ["fortune oil"],
		devanagari: ["फॉर्च्यून तेल"],
		provenance: "seed:owner-directed-2026-12-12-brand-lines",
		packs: [
			{ id: "fortune-tel-500ml", pack: 500, unit: "ml" },
			{ id: "fortune-tel-1000ml", pack: 1000, unit: "ml" },
		],
	},
	{
		name: "parle biscuit",
		aliases: ["parle"],
		devanagari: ["पारले बिस्कुट"],
		provenance: "seed:owner-directed-2026-12-12-brand-lines",
		packs: [{ id: "parle-biscuit-5rs", pack: 5, unit: "rs" }],
	},
	{
		name: "britannia biscuit",
		aliases: ["britannia"],
		devanagari: ["ब्रिटेनिया बिस्कुट"],
		provenance: "seed:owner-directed-2026-12-12-brand-lines",
		packs: [{ id: "britannia-biscuit-10rs", pack: 10, unit: "rs" }],
	},
];

export function flattenCatalog(items = catalogItems) {
	return items.flatMap((item) =>
		(item.packs || []).map((p) => {
			const row = { id: p.id, name: item.name, pack: p.pack, unit: p.unit };
			if (p.kind) row.kind = p.kind;
			if (p.step) row.step = p.step;
			return row;
		}),
	);
}

export const catalog = flattenCatalog();

export function tombstonedNames(items = catalogItems) {
	return new Set(items.filter((i) => i.tombstoned).map((i) => i.name));
}

// Brand tokens are input-only modifiers (finding 166): "tata tea" orders
// chai; the brand never widens what a token matches on its own.
export function brandTokens(items = catalogItems) {
	return new Set(items.flatMap((i) => i.brands || []));
}

export function addCatalogItem(item) {
	if (!item || typeof item.name !== "string" || !item.name.trim())
		throw new Error("Catalog item needs a name");
	// Names are stored normalized: normalize() lowercases all speech, so a
	// mixed-case catalog name would be unreachable (review round 5).
	const name = item.name.trim().toLowerCase();
	if (!Array.isArray(item.packs) || !item.packs.length)
		throw new Error(`Catalog item ${name} needs at least one pack`);
	for (const field of ["aliases", "devanagari", "brands"]) {
		if (item[field] !== undefined && (!Array.isArray(item[field]) || item[field].some((v) => typeof v !== "string")))
			throw new Error(`Catalog item ${name}: ${field} must be an array of strings`);
	}
	if (catalogItems.some((i) => i.name === name))
		throw new Error(`Catalog item ${name} already exists`);
	const seen = new Set();
	for (const p of item.packs) {
		if (!p || typeof p.id !== "string" || !p.id || !Number.isInteger(p.pack) || p.pack <= 0 || typeof p.unit !== "string" || !p.unit)
			throw new Error(`Catalog pack in ${name} needs id, positive integer pack and unit`);
		if (seen.has(p.id))
			throw new Error(`Catalog pack id ${p.id} repeated inside ${name}`);
		seen.add(p.id);
		if (catalog.some((r) => r.id === p.id))
			throw new Error(`Catalog pack id ${p.id} already exists`);
	}
	// Copy on push: caller-side mutation must not drift grouped vs flat.
	const stored = {
		name,
		aliases: (item.aliases || []).map((a) => a.trim().toLowerCase()),
		devanagari: [...(item.devanagari || [])],
		provenance: item.provenance,
		packs: item.packs.map((p) => {
			const pack = { id: p.id, pack: p.pack, unit: p.unit };
			if (p.kind) pack.kind = p.kind;
			if (p.step) pack.step = p.step;
			return pack;
		}),
	};
	catalogItems.push(stored);
	for (const p of stored.packs) {
		const row = { id: p.id, name: stored.name, pack: p.pack, unit: p.unit };
		if (p.kind) row.kind = p.kind;
		if (p.step) row.step = p.step;
		catalog.push(row);
	}
	return stored;
}

export function tombstoneCatalogItem(name) {
	const item = catalogItems.find((i) => i.name === name);
	if (!item) return false;
	item.tombstoned = true;
	return true;
}

// Spoken-output forms for runtime vocabulary (finding 168, OD-L option (a)):
// the first captured Devanagari form of each item is its pronunciation. The
// item's own form is authored before any brand compound, so index 0 is the
// name's pronunciation, not "टाटा चाय". An item with no captured form is
// absent — its replies then demote to the browser voice honestly (the
// finding-74 rule) instead of guessing a pronunciation. Static curated words
// in speech-text.js keep priority over these forms.
export function spokenCatalogWords(items = catalogItems) {
	const words = {};
	for (const item of items) {
		const form = (item.devanagari || [])[0];
		if (form) words[item.name] = form;
	}
	return words;
}
