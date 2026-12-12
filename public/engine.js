import { catalog, catalogItems, tombstonedNames, brandTokens, addCatalogItem } from "./catalog.js";
export { catalog };
const words = {
	zero: 0,
	shunya: 0,
	ek: 1,
	one: 1,
	do: 2,
	two: 2,
	teen: 3,
	tin: 3,
	three: 3,
	char: 4,
	chaar: 4,
	four: 4,
	panch: 5,
	paanch: 5,
	five: 5,
	che: 6,
	chhe: 6,
	six: 6,
	saat: 7,
	sath: 7,
	seven: 7,
	aath: 8,
	eight: 8,
	nau: 9,
	nine: 9,
	das: 10,
	ten: 10,
	// Fraction words: usable by the loose-weight pair loop; quantities()
	// keeps them out of packet counts via its integer filter.
	dedh: 1.5,
	aadha: 0.5,
	बीस: 20,
};
const hindi = {
	हाँ: "haan",
	हां: "haan",
	मुझे: "mujhe",
	चाहिए: "chahiye",
	दीजिए: "dijiye",
	दीजिये: "dijiye",
	एक: "ek",
	दो: "do",
	तीन: "teen",
	चार: "char",
	पांच: "panch",
	पाँच: "panch",
	छह: "che",
	छः: "che",
	हटा: "hata",
	हटाओ: "hatao",
	जोड़: "jod",
	सात: "saat",
	आठ: "aath",
	नौ: "nau",
	दस: "das",
	सौ: "sau",
	सो: "sau",
	पचास: "pachas",
	ग्राम: "gram",
	किलो: "kilo",
	लीटर: "litre",
	आधा: "aadha",
	डेढ़: "dedh",
	पहला: "pehla",
	पहले: "pehle",
	नहीं: "nahi",
	वापस: "wapas",
	खराब: "kharab",
	पहली: "pehli",
	चाय: "chai",
	नमक: "namak",
	चीनी: "chini",
	शक्कर: "chini",
	पैकेट: "packet",
	// Whisper-turbo spelling variants observed on the pool-2 benchmark
	// clips (12 Dec 2026): perfect transcripts rejected on these tokens
	// alone — same class as the करो fix. चाहे is deliberately NOT mapped
	// (common word, ambiguous).
	चाई: "chai",
	पाकेट: "packet",
	पेकीट: "packet",
	पकेट: "packet",
	वाले: "wale",
	बाले: "wale",
	वाली: "wali",
	वाला: "wala",
	// Devanagari relative-answer and brand forms (T22 pack review
	// round 11): छोटी/बड़ी answers and टी (tea) otherwise reject before
	// the relative/brand logic can see them.
	छोटी: "chhoti",
	छोटा: "chhota",
	बड़ी: "badi",
	बड़ा: "bada",
	टी: "tea",
	कर: "kar",
	करो: "karo",
	लिखो: "likho",
	लिख: "likh",
	और: "aur",
	ड्राफ्ट: "draft",
	सेव: "save",
	रद्द: "cancel",
	टाटा: "tata",
	लिप्टन: "lipton",
	आशिर्वाद: "aashirvaad",
	फॉर्च्यून: "fortune",
	पारले: "parle",
	ब्रिटेनिया: "britannia",
	शर्मा: "sharma",
	जी: "ji",
	ऑर्डर: "order",
	आर्डर: "order",
	के: "ke",
	का: "ka",
	की: "ki",
	में: "mein",
};
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Match whole Devanagari words, longest first. A substring match would rewrite a
// mapped syllable inside a longer word and corrupt it.
const hindiWords = new RegExp(
	`(?<![\\p{L}\\p{M}])(${Object.keys(hindi)
		.sort((a, b) => b.length - a.length)
		.map(escapeRegExp)
		.join("|")})(?![\\p{L}\\p{M}])`,
	"gu",
);
// Runtime-added items carry their Devanagari forms in the grouped schema;
// normalize must consume them too, or a runtime SKU is unreachable from
// Devanagari speech (review round 5). Rebuilt only when the form set changes.
let runtimeFormsCache = {sig: null, re: null, map: null};
function runtimeHindiForms() {
	const entries = [];
	for (const item of catalogItems) {
		if (item.tombstoned) continue;
		for (const form of item.devanagari || []) entries.push([form, item.name]);
	}
	const sig = entries.map((e) => e.join("=")).join("|");
	if (runtimeFormsCache.sig !== sig) {
		const map = Object.fromEntries(entries);
		const re = entries.length
			? new RegExp(
				`(?<![\\p{L}\\p{M}])(${entries.map((e) => escapeRegExp(e[0])).sort((a, b) => b.length - a.length).join("|")})(?![\\p{L}\\p{M}])`,
				"gu",
			)
			: null;
		runtimeFormsCache = {sig, re, map};
	}
	return runtimeFormsCache;
}
export function normalize(input) {
	let s = String(input || "")
		.toLowerCase()
		.normalize("NFC")
		.replace(/[०-९]/g, (c) => String("०१२३४५६७८९".indexOf(c)));
	s = s.replace(hindiWords, (word) => ` ${hindi[word]} `);
	const runtime = runtimeHindiForms();
	if (runtime.re) s = s.replace(runtime.re, (word) => ` ${runtime.map[word]} `);
	return s
		.replace(/\btín\b/g, "tin")
		.replace(/\bvali\b/g, "wali")
		.replace(/saugram/g, "sau gram")
		.replace(/sogram/g, "so gram")
		.replace(/\bchaay\b/g, "chai")
		.replace(/\bpaket\b/g, "packet")
		.replace(/\bliko\b/g, "likho")
		.replace(/\bsalt\b/g, "namak")
		.replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
		.trim()
		.replace(/\s+/g, " ");
}
const numberToken =
	/^(\d+|ek|one|do|two|teen|tin|three|char|chaar|four|panch|paanch|five|che|chhe|six|saat|seven|aath|eight|nau|nine|das|ten)$/;
function num(s) {
	return /^\d+$/.test(s) ? Number(s) : words[s];
}
// Spoken synonyms are the grouped item's aliases (catalog.js schema v2):
// input aliases only, never spoken back, so they need no Devanagari entry
// in speech-text.js. The exported snapshot below is the seed view;
// itemFor() reads aliases live so runtime-added items work.
export const itemSynonyms = Object.fromEntries(
	catalogItems.map((i) => [i.name, [...(i.aliases || [])]]),
);
export function itemFor(s) {
	const tombstoned = tombstonedNames();
	const catalogOrder = [...new Set(catalog.map((item) => item.name))];
	const candidates = [];
	for (const name of catalogOrder) {
		if (tombstoned.has(name)) continue;
		const aliases = catalogItems.find((i) => i.name === name)?.aliases || [];
		// Unicode-aware boundaries: \b is ASCII-only and never matches
		// around Devanagari names (review round 6).
		const re = new RegExp(
			`(?<![\\p{L}\\p{N}_])(?:${[name, ...aliases].map(escapeRegExp).join("|")})(?![\\p{L}\\p{N}_])`,
			"gu",
		);
		for (const match of s.matchAll(re)) candidates.push({ name, start: match.index, len: match[0].length });
	}
	// Longest match wins overlaps, per OCCURRENCE: "tata chai" must not
	// fire generic "chai" at the same span, but a later standalone "chai"
	// clause still resolves to the generic line (round-16 major). Output
	// order stays catalog order, as before.
	candidates.sort((a, b) => b.len - a.len || a.start - b.start);
	const taken = [];
	const accepted = [];
	for (const c of candidates) {
		if (taken.some((t) => c.start < t.start + t.len && t.start < c.start + c.len)) continue;
		taken.push(c);
		accepted.push(c.name);
	}
	return catalogOrder.filter((name) => accepted.includes(name));
}
// Only classify simple, complete quantity / packet / product clauses. Other
// wording remains unresolved rather than being guessed or partially applied.
function packetRequests(s) {
	const clauses = s.split(/\s+(?:aur|and)\s+/);
	if (!clauses.length || clauses.length > 4) return null;
	// Products are one token, or two when the pair is a recorded brand
	// variant ("tata chai do packet") or a teachable unknown brand
	// ("pg chai do packet" -> catalog-add offer). Two-token products are
	// validated after the match below; anything else stays unresolved.
	// Single-token alternative FIRST so "besan ke 3 packet" keeps product
	// "besan" + ke; backtracking reaches the two-token form when needed.
	const productPattern = `(?:[\\p{L}\\p{M}]{1,40}|[\\p{L}\\p{M}]{1,40}\\s+[\\p{L}\\p{M}]{1,40})`;
	const parsed = clauses.map(clause => {
		const countFirst = clause.match(new RegExp(`^(?<count>\\S+) packets? (?<product>${productPattern})(?: likho)?$`, "u"));
		const match = countFirst || clause.match(new RegExp(`^(?<product>${productPattern})(?: ke)? (?<count>\\S+) packets?(?: likho)?$`, "u"));
		if (!match || !numberToken.test(match.groups.count)) return null;
		const quantity = num(match.groups.count);
		if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 999) return null;
		const {product} = match.groups;
		const hits = itemFor(product);
		const isVariant = hits.length === 1 && catalogItems.some((i) => i.name === product || (i.aliases || []).includes(product));
		let supported = hits.length === 1 && (!product.includes(" ") || isVariant);
		if (product.includes(" ")) {
			const [first] = product.split(/\s+/);
			if (!isVariant && !(hits.length === 1 && !allowedWords.has(first) && !fillers.has(first))) return null;
			supported = isVariant;
		}
		return {quantity, product, supported};
	});
	if (parsed.some(item => !item)) return null;
	return parsed;
}
const allowedWords = new Set((
	"sharma ji ke ka ki ko mein me order draft chai tea chini cheeni sugar shakkar likho likhna add jodo aur and wale wali wala kaise gram grams gm g kilo kilogram kg packet packets pack packs pkt kar karo kardo badlo badal do change set please mujhe chahiye chahie de dena dijiye rakh lo likh haan ha theek thik okay ok cancel radd undo chhoti chota badi bada aadha nahi nahin jod hata hatao pehle pehla pehli litre liter ltr ml millilitre millilitres milliliter milliliters rupay rupaye rs 100 500 1000 sau so hundred five panch paanch 1 ek one " +
	Object.keys(words).join(" ")
).split(" "));
// A catalog name is valid input by definition. The matcher answers that
// question, so a new SKU never needs a second word list here.
function hasUnexpectedWords(s) {
	const brands = brandTokens();
	// Multiword catalog names ("tata chai", taught "pg chai") contribute
	// their tokens as vocabulary ONLY when that item actually matched this
	// utterance — a blanket exemption lets taught/tombstoned brand tokens
	// leak into unrelated orders or degrade silently (round 18 minors).
	const matched = new Set(itemFor(s));
	const nameTokens = new Set(
		catalogItems.filter((i) => matched.has(i.name)).flatMap((i) => [i.name, ...(i.aliases || [])].join(" ").split(/\s+/)),
	);
	return s
		.split(" ")
		.some((x) => !/^\d+$/.test(x) && !allowedWords.has(x) && !brands.has(x) && !nameTokens.has(x) && !itemFor(x).length);
}
function packs(s) {
	const hits = [];
	// OD-A parser generalization (owner-approved 12 Dec 2026): arbitrary
	// gram weights, litre/ml volumes, and rupee price-point packs join the
	// original seed sizes. Capture groups: 1=grams, 2=ml, 3+4=decimal
	// litres (normalize splits "1.5" into "1 5"), 5=litres, 6=price.
	// Order matters: aadha-kilo and explicit gram numbers win over the
	// trailing-unit "kilo" (so "500 kilo" binds 500, never 1000); the
	// price-point alternative is last and capped at two digits so
	// "500 wala" stays a gram pack via the earlier 500 alternative.
	const re =
		/\b(?:aadha\s*(?:kilo|kg|kilogram)|(\d{2,5})\s*(?:g|gm|grams?)\b|(\d{2,5})\s*(?:ml|millilitres?|milliliters?)\b|(\d+) (\d{1,3}) (?:litres?|liters?|ltr)\b|(\d+)\s*(?:litres?|liters?|ltr)\b|(?:[2-9]|two|do|three|teen|tin|four|char|chaar|five|panch|paanch|six|che|chhe|seven|saat|eight|aath|nine|nau)\s*(?:kilo|kg|kilogram)|(?:5|five|panch|paanch)\s*(?:sau|so|hundred)|500|(?:1|one|ek)\s*(?:kilo|kg|kilogram)|1000|(?:sau|so|hundred)|100|([1-9]\d?)\s*(?:rupay|rupaye|rs|₹)?\s*(?:wala|wali|wale))\s*(?:g|gm|gram|grams|kilo|kg|kilogram)?\b/g;
	let m;
	while ((m = re.exec(s))) {
		const t = m[0];
		let value, unit = "g";
		if (/\baadha\b/.test(t)) value = 500;
		else if (m[1]) value = parseInt(m[1], 10);
		else if (m[2]) { value = parseInt(m[2], 10); unit = "ml"; }
		else if (m[3] && m[4]) { value = parseInt(m[3], 10) * 1000 + parseInt(m[4], 10) * (1000 / 10 ** m[4].length); unit = "ml"; }
		else if (m[5]) { value = parseInt(m[5], 10) * 1000; unit = "ml"; }
		else if (m[6]) { value = parseInt(m[6], 10); unit = "rs"; }
		else if (/^(?:[2-9]|two|do|three|teen|tin|four|char|chaar|five|panch|paanch|six|che|chhe|seven|saat|eight|aath|nine|nau)\s+(?:kilo|kg|kilogram)\b/.test(t.trim())) value = num(t.trim().split(/\s+/)[0]) * 1000;
		else if (/\b(500|five|panch|paanch|5)\b/.test(t)) value = 500;
		else if (/(1000|\b(?:1|one|ek)\s*(?:kilo|kg|kilogram))/.test(t)) value = 1000;
		else value = 100;
		hits.push({ value, unit, start: m.index, end: re.lastIndex });
	}
	return hits;
}
const packMatches = (catalogRow, hit) => {
	if (catalogRow.pack !== hit.value || (hit.unit !== undefined && catalogRow.unit !== hit.unit)) return false;
	// Speech hits carry no kind: a loose row only matches speech when no
	// packet row shares its name+pack+unit (the chini 1000 g ambiguity —
	// otherwise packet clarification deadlocks on two identical choices).
	if (catalogRow.kind === "loose")
		return !catalog.some((r) => r.name === catalogRow.name && r.pack === catalogRow.pack && r.unit === catalogRow.unit && r.kind !== "loose");
	return true;
};
const packetChoices = (rowsList) =>
	rowsList.filter((r) => !(r.kind === "loose" && rowsList.some((o) => o !== r && o.name === r.name && o.pack === r.pack && o.unit === r.unit && o.kind !== "loose")));
function quantities(s, packHits) {
	const tokens = [...s.matchAll(/\b[\p{L}\p{N}]+\b/gu)];
	const found = [];
	for (let i = 0; i < tokens.length; i++) {
		const t = tokens[i];
		if (!numberToken.test(t[0])) continue;
		if (packHits.some((p) => t.index >= p.start && t.index < p.end)) continue;
		if (
			t[0] === "do" &&
			["kar", "karo", "likh", "badal"].includes(tokens[i - 1]?.[0])
		)
			continue;
		const n = num(t[0]);
		if (!Number.isSafeInteger(n) || n < 1 || n > 999) continue;
		const after = tokens[i + 1]?.[0] || "";
		if (
			[
				"gram",
				"grams",
				"gm",
				"g",
				"kg",
				"kilo",
				"kilogram",
				"sau",
				"hundred",
			].includes(after)
		)
			continue;
		found.push({
			value: n,
			start: t.index,
			end: t.index + t[0].length,
			packet: /^(packet|packets|pack|packs|pkt)$/.test(after),
		});
	}
	return found;
}
// Explicit multi-product clauses (R1, 12 Dec 2026): two clauses joined by
// aur/and, each independently yielding exactly one (item, pack, quantity)
// triple with no unexpected words. Anything else returns null and the
// caller falls through to today's safe reject — never a partial apply.
function parseExplicitMulti(s) {
	const clauses = s.split(/\s+(?:aur|and)\s+/);
	if (clauses.length !== 2) return null;
	const parts = [];
	for (const clause of clauses) {
		if (!clause.trim() || hasUnexpectedWords(clause)) return null;
		const cp = packs(clause);
		const citems = itemFor(clause);
		const cq = quantities(clause, cp);
		if (cp.length !== 1 || citems.length !== 1 || cq.length !== 1) return null;
		parts.push({ name: citems[0], pack: cp[0].value, unit: cp[0].unit, quantity: cq[0].value });
	}
	return parts;
}
// Partial multi-product clauses (T26 phase 1b): each aur/and clause yields
// exactly one item and one quantity, with at most one pack hit. A sized
// clause stages immediately; an unsized clause queues for clarification.
function parseMultiClauses(s) {
	const clauses = s.split(/\s+(?:aur|and)\s+/);
	if (clauses.length < 2 || clauses.length > 4) return null;
	const parts = [];
	for (const clause of clauses) {
		if (!clause.trim() || hasUnexpectedWords(clause)) return null;
		const cp = packs(clause);
		const citems = itemFor(clause);
		const cq = quantities(clause, cp);
		if (cp.length > 1 || citems.length !== 1 || cq.length !== 1) return null;
		parts.push({ name: citems[0], packHit: cp[0] || null, quantity: cq[0].value });
	}
	return parts;
}
// Plan a multi-item turn into staged rows + a spoken-order question queue.
// Single-packet-choice items auto-stage (only one packet row exists, so
// asking would be ceremony); loose-only items still ask, exactly as the
// single-item flow does today. A duplicate item or a sized clause whose
// pack is not in the catalog rejects the whole turn (null): atomicity
// means the queue either stages everything or changes nothing.
function planMulti(parts) {
	const names = new Set();
	const staged = [];
	const queue = [];
	// seq preserves spoken order across staged/queued items; it is stripped
	// before anything reaches rows (unstaged below).
	parts.forEach((part, seq) => {
		if (names.has(part.name)) return;
		names.add(part.name);
		if (part.packHit) {
			const item = catalog.find((c) => c.name === part.name && packMatches(c, part.packHit));
			if (!item || staged.some((x) => x.id === item.id)) return;
			staged.push({ ...item, quantity: part.quantity, seq });
		} else {
			const choices = packetChoices(catalog.filter((c) => c.name === part.name));
			if (!choices.length) return;
			if (choices.length === 1 && !choices[0].kind)
				staged.push({ ...choices[0], quantity: part.quantity, seq });
			else queue.push({ name: part.name, quantity: part.quantity, choices, seq });
		}
	});
	if (names.size !== parts.length || staged.length + queue.length !== parts.length) return null;
	return { staged, queue };
}
const unstaged = (rows) => rows.map(({ seq, ...r }) => r);
// Anchored correction grammar (product-gaps batch, owner-directed
// 12 Dec 2026). Each parser returns null on ANY ambiguity — the caller
// then falls through to today's honest rejects, never a guess.
function parseNegation(s, items) {
	if (items.length !== 1) return null;
	const toks = s.split(" ");
	const ni = toks.findIndex((t) => t === "nahi" || t === "nahin");
	if (ni < 1 || ni + 1 >= toks.length) return null;
	const tail = toks.slice(ni + 2);
	const tailOk = !tail.length
		|| (tail.length === 1 && ["kar", "kardo", "karo"].includes(tail[0]))
		|| (tail.length === 2 && tail[0] === "kar" && tail[1] === "do");
	if (!tailOk) return null;
	const oldTok = toks[ni - 1], newTok = toks[ni + 1];
	if (!numberToken.test(oldTok) || !numberToken.test(newTok)) return null;
	const oldQty = num(oldTok), newQty = num(newTok);
	if (!Number.isSafeInteger(oldQty) || !Number.isSafeInteger(newQty) || newQty < 1 || newQty > 999) return null;
	const prefix = toks.slice(0, ni - 1).join(" ");
	if (!itemFor(prefix).includes(items[0])) return null;
	const packHits = packs(prefix);
	if (packHits.length > 1 || quantities(prefix, packHits).length) return null;
	return { name: items[0], packHit: packHits[0] || null, oldQty, newQty };
}
// Return lines (Phase A, order-anatomy §5): goods going BACK to the
// supplier — damaged/short/near-expiry/expired/unsold/wrong-item.
// Packet returns only in this phase; loose returns stay honest rejects.
// This is NOT draft-row removal ("hata do" above edits the draft only).
function parseReturn(s, items, p, q, raw) {
	if (items.length !== 1 || !/\bwapas\b/.test(s)) return null;
	if ((s.match(/\bwapas\b/g) || []).length > 1) return null; // doubled cue: reject, don't guess (round 21 nit)
	// Negated return ("wapas mat karna") must never apply (round 20 major).
	if (/\bwapas\s+(mat|nahi|nahin)\b/.test(s) || /\b(mat|nahi|nahin)\s+kar(?:na|do|dijiye)?\b[^.]*\bwapas\b/.test(s)) return null;
	let reason = "other";
	if (/expiry\s+paas|date\s+paas/.test(s)) reason = "near-expiry";
	else if (/expir/.test(s)) reason = "expired";
	else if (/toot|tuta|leak|kharab/.test(s)) reason = "damaged";
	else if (/nahi\s+bik|unsold/.test(s)) reason = "unsold";
	else if (/galat/.test(s)) reason = "wrong-item";
	else if (/\bkam\b.*\b(aaya|aaye)\b|short/.test(s)) reason = "short";
	let catRow = null;
	if (p.length === 1) catRow = catalog.find((c) => c.name === items[0] && c.kind !== "loose" && packMatches(c, p[0])) || null;
	else if (p.length === 0) {
		const only = packetChoices(catalog.filter((c) => c.name === items[0]));
		if (only.length === 1) catRow = only[0];
	}
	if (!catRow) return { missingPack: true };
	// Date digits (2026 01 15 after normalize) must not count as quantity.
	const qClean = quantities(s.replace(/\b\d{4} \d{2} \d{2}\b/, " "), p);
	if (qClean.length !== 1) return { missingQty: true };
	const batch = String(raw || "").match(/batch\s*[:#-]??\s*([^\s,;।.!?]+)/i)?.[1] || null;
	const expiryMatch = String(raw || "").match(/(\d{4})-(\d{2})-(\d{2})/);
	let expiry = null;
	if (expiryMatch) {
		const [y, mo, d] = [Number(expiryMatch[1]), Number(expiryMatch[2]), Number(expiryMatch[3])];
		const dt = new Date(Date.UTC(y, mo - 1, d));
		if (dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d) expiry = expiryMatch[0];
	}
	return { row: { ...catRow, kind: "return", reason, quantity: qClean[0].value, ...(batch ? { batch } : {}), ...(expiry ? { expiry } : {}) } };
}
function parseRelativeAdd(s, items) {
	const m = s.match(/(?:^|\s)([\p{L}\p{N}]+)\s+(?:packets?\s+)?aur\s+jod\s+do$/u);
	if (!m || !numberToken.test(m[1])) return null;
	const delta = num(m[1]);
	if (!Number.isSafeInteger(delta) || delta < 1 || delta > 999) return null;
	const prefix = s.slice(0, m.index).trim();
	if (!prefix) return { delta, name: null, packHit: null };
	if (items.length !== 1 || !itemFor(prefix).includes(items[0])) return null;
	const packHits = packs(prefix);
	if (packHits.length > 1 || quantities(prefix, packHits).length) return null;
	return { delta, name: items[0], packHit: packHits[0] || null };
}
// Draft-local voice remove (OD-J boundary preserved: this removes draft
// rows exactly like the screen Remove button — saved-data deletion
// stays button-only behind its confirm + undo window).
function parseVoiceRemove(s, items, state) {
	// Return lines are goods going back — never draft-remove targets
	// (round 20 major): corrections/removal address purchase lines.
	const structured = structuredRows(state.rows).filter((r) => r.kind !== "return");
	if (/^(pehle|pehla|pahle)\s+(wala|wali)\s+hata\s+do$/.test(s)) {
		if (!structured.length) return null;
		return { keys: [rowKey(structured[0])] };
	}
	if (!/\bhata\s+do$/.test(s) || items.length !== 1) return null;
	const prefix = s.replace(/\s*hata\s+do$/, "").trim();
	if (!itemFor(prefix).includes(items[0])) return null;
	const packHits = packs(prefix);
	if (packHits.length > 1 || quantities(prefix, packHits).length) return null;
	const rows = structured.filter((r) => r.name === items[0]);
	if (packHits.length === 1) {
		const row = rows.find((r) => packMatches(r, packHits[0]));
		return row ? { keys: [rowKey(row)] } : { keys: [] };
	}
	return { keys: rows.map((r) => rowKey(r)) };
}
function multiQuestion(pending) {
	const current = pending.queue[0];
	return `${packQuestion(current.choices)} Pehle ${current.name} batayein.`;
}
function stagedPrefix(staged) {
	if (!staged.length) return "";
	return (
		staged
			.map((r) =>
				r.kind === "loose"
					? `${capitalize(r.name)} ${looseAmount(r)} hai.`
					: `${capitalize(r.name)} ${packText(r)} hai.`,
			)
			.join(" ") + " "
	);
}
// One spelling of a pack size for every sentence. The unit comes from the
// catalog row, so a new unit or a loose-goods SKU changes data, not prose.
function packText(item) {
	if (item.unit === "rs") return `${item.pack} wala`;
	if (item.unit === "ml") return item.pack >= 1000 ? `${item.pack / 1000} litre` : `${item.pack} ml`;
	return item.unit === "g" && item.pack >= 1000 && item.pack % 1000 === 0
		? `${item.pack / 1000} kilo`
		: `${item.pack} ${item.unit === "g" ? "gram" : item.unit}`;
}
function looseAmount(row) {
	const grams = row.quantity * (row.step || 500);
	return grams >= 1000 && grams % 1000 === 0 ? `${grams / 1000} kilo` : `${grams} gram`;
}
// Reply examples come from the catalog, so a fourth SKU appears in the sentence
// that asks for it. A new catalog name needs a Devanagari entry in
// speech-text.js; tests/speech-text.test.js enforces that rule.
function catalogNames() {
	const tombstoned = tombstonedNames();
	return [...new Set(catalog.filter((item) => !tombstoned.has(item.name)).map((item) => item.name))].join(" ya ");
}
function packSizes() {
	const tombstoned = tombstonedNames();
	return [...new Set(catalog.filter((item) => !tombstoned.has(item.name)).map(packText))].join(", ").replace(/, ([^,]*)$/, " ya $1");
}
function capitalize(text) {
	return text.charAt(0).toUpperCase() + text.slice(1);
}
function packLabel(item) {
	return `${packText(item)} wale`;
}
function packQuestion(choices) {
	return [...new Set(choices.map(packLabel))].join(" ya ") + "?";
}
function readback(rows) {
	const items = rows.filter((row) => row?.kind !== "noted");
	const notes = rows.filter((row) => row?.kind === "noted");
	if (!items.length && !notes.length) return "Draft abhi khaali hai.";
	const RETURN_LABELS = { damaged: "toota hua", expired: "expired", "near-expiry": "expiry paas", unsold: "nahi bika", "wrong-item": "galat item", short: "kam aaya", other: "" };
	const spoken = items
		.map((r) => r.kind === "return"
			? `${packText(r)} ${r.name}${RETURN_LABELS[r.reason] ? ` ${RETURN_LABELS[r.reason]}` : ""} wapas ${r.quantity} packet`
			: r.kind === "loose" ? `${looseAmount(r)} ${r.name}` : `${packText(r)} ${r.name} ke ${r.quantity} packet`);
	// A noted row is spoken in its own phrasing: an unmapped noted name demotes
	// the reply honestly (finding-74 rule) instead of inventing a pronunciation.
	for (const note of notes) spoken.push(`${note.name} note mein hai`);
	return spoken.join(", ") + ".";
}
const unchanged = (state, reply) => ({ state, reply, changed: false });
// The badge says what is on the device only while the draft matches it. Compare
// the fields a saved draft keeps, so an answer that repeats the stored quantity
// does not ask for a save that would write the same rows again.
// Draft-line identity (Phase A returns): a purchase line and a return
// line for the same catalog pack coexist, so identity is more than id.
export function rowKey(row) {
	return [row?.id || "", row?.kind || "", row?.reason || "", row?.batch || ""].join("|");
}
export function sameRows(left = [], right = []) {
	return (
		left.length === right.length &&
		left.every((row, index) => {
			const other = right[index];
			return (
				Boolean(other) &&
				row.id === other.id &&
				row.name === other.name &&
				row.pack === other.pack &&
				row.quantity === other.quantity &&
				(row.kind || undefined) === (other.kind || undefined) &&
				(row.reason || undefined) === (other.reason || undefined) &&
				(row.batch || undefined) === (other.batch || undefined) &&
				(row.expiry || undefined) === (other.expiry || undefined)
			);
		})
	);
}
// A saved record is the whole record: the rows for a restock draft, and the rows
// plus the name and note for a customer order. The device copy holds the same
// fields, so one comparison serves both. The copy is storage state, not draft
// state, so the caller passes it in.
export function recordMatches(rows, details, copy) {
	if (!copy || !Array.isArray(copy.rows) || !sameRows(rows, copy.rows)) return false;
	if (!details) return true;
	return details.name === copy.name && details.note === copy.note;
}
// Every row change goes through here, so one rule decides the badge: it stays
// saved only if the whole record equals the device copy. The copy is a storage
// fact, not draft data, so a caller passes it as an argument and the state stays
// the draft alone. No copy (null) means the two cannot be compared, so the badge
// is NOT SAVED. The readback still has to be played before a save.
function withRows(state, rows, deviceCopy = null, details = null) {
	const changed = !sameRows(rows, state.rows);
	return {
		...state,
		rows,
		// A readback confirms what changed. When an answer repeats the draft,
		// there is nothing new to hear, so a saved draft keeps its word and the
		// next save is not blocked for no reason.
		needsReadback: changed ? true : state.needsReadback,
		saved: recordMatches(rows, details, deviceCopy),
	};
}
// A saved draft is a trust boundary. Validate it here so a caller cannot load
// rows that no order path would have written. The device copy belongs to the
// storage layer, so `initialState` does not hold it.
export function initialState(saved = null, mode = "restock") {
	const id = mode === "customer" ? "customer-draft" : "sharma-draft";
	if (saved == null)
		return { rows: [], pending: null, needsReadback: false, id, saved: false };
	const valid = validateSaved(saved, id);
	if (!valid) throw new Error("Saved draft is invalid");
	return { rows: valid.rows, pending: null, needsReadback: false, id: valid.id, saved: true };
}
// The page shows a reply before the user speaks, and again after a mode switch.
// That reply must agree with the draft that is already on screen: a saved draft
// that greets the user with "say your first item" reads as an empty draft.
export function openingReply(state, mode = "restock") {
	const count = structuredRows(state.rows).length;
	const notes = state.rows.length - count;
	if (!count && !notes)
		return mode === "customer"
			? "Customer ka item batayein. Review this draft before saving."
			: "Bolkar apna pehla item batayein. Your draft will appear here.";
	if (!count)
		return mode === "customer"
			? `Customer ka ${notes} note ${notes === 1 ? "hai" : "hain"} draft mein. Review this draft before saving.`
			: "Bolkar apna pehla item batayein. Your draft will appear here.";
	const items = `Draft mein ${count} item ${count === 1 ? "hai" : "hain"}`;
	return state.saved
		? `${items}, aur yeh isi device par save hai. Neeche list dekhein.`
		: `${items}, par yeh abhi save nahi hua. Neeche list dekhein.`;
}

// Noted rows (T33, OD-K sub-decision B): what the customer asked for, kept as
// heard in a customer draft. They are never counted as items, never bound to
// the catalog, and never become a structured order until the shopkeeper adds
// the item through the catalog-add flow (finding 157). Loose rows are
// structured order lines and count here; only noted rows are excluded.
export function structuredRows(rows = []) {
	return rows.filter((row) => row?.kind !== "noted");
}
// The noted-row bound mirrors validateSaved's, enforced at creation: a draft
// must never be saveable past what it can reload, or the eleventh note turns
// the next startup into a storage error.
const NOTE_LIMIT = 10;
function declineToNote(state, pend, deviceCopy, currentDetails) {
	if (state.rows.filter((row) => row.kind === "noted").length >= NOTE_LIMIT)
		return {
			state: {...state, pending: null},
			reply: `${pend.name} note nahi hua. Note list full hai. Koi badlav nahi hua.`,
			changed: false,
			observed: pend.name,
		};
	const rows = [...state.rows, { kind: "noted", id: `note-${pend.name}-${state.rows.filter((r) => r.kind === "noted" && r.name === pend.name).length + 1}`, name: pend.name, quantity: pend.quantity, ...(pend.devanagari ? { devanagari: pend.devanagari } : {}) }];
	return {
		state: {...withRows(state, rows, deviceCopy, currentDetails), pending: null},
		reply: `${pend.name} note mein likh liya. ${readback(rows)}`,
		changed: !sameRows(rows, state.rows),
		observed: pend.name,
	};
}
// Promotion (the "promote via the add flow" clause): the note's own screen
// affordance starts the same catalog-add flow, carrying the note's id so the
// note graduates into the structured row on success — never automatic.
export function promoteNotedRow(state, notedId) {
	const note = state.rows.find((row) => row.id === notedId && row.kind === "noted");
	if (!note || state.pending) return state;
	return { ...state, pending: { kind: "catalog-add", name: note.name, quantity: note.quantity, notedId: note.id } };
}

// Live speech carries hesitation sounds. They carry no order content, so drop
// them before the unexpected-word guard instead of rejecting a good order.
const fillers = new Set(["umm", "uhh", "uh", "hmm", "arre", "arey", "accha", "acha", "yaar", "zara", "matlab", "bhaiya", "suno"]);
// Discourse openers are stripped before every guard (12 Dec 2026 probe):
// "bhaiya suno chai …" is an order, not unknown speech.
function withoutFillers(s) {
	return s.split(" ").filter((word) => !fillers.has(word)).join(" ").trim();
}
// Finding 166: a brand token immediately before a recognized item is a
// modifier, not an order word — "tata tea 100 gram ke 4 packet" orders chai.
// Strip only that adjacency: a brand alone, or before an unrecognized word,
// stays and the guard rejects honestly (the finding-85 property survives).
function stripBrands(s) {
	const brands = brandTokens();
	const tokens = s.split(" ");
	const out = [];
	// A seeded brand variant ("tata chai") is recorded intent: when the
	// brand+item pair names a catalog item, the brand stays and the
	// parser resolves the variant line. Only unseeded brand combos fall
	// back to modifier stripping (owner correction, 12 Dec 2026 —
	// supersedes finding 166 option (a) for seeded brands).
	const variantOf = (brand, itemName) =>
		itemName && catalogItems.some((i) => i.name === `${brand} ${itemName}`);
	for (let i = 0; i < tokens.length; i++) {
		const tok = tokens[i];
		if (brands.has(tok)) {
			const prevItem = out.length ? itemFor(out[out.length - 1])[0] : null;
			if (prevItem && variantOf(tok, prevItem)) {
				out[out.length - 1] = tok;
				out.push(prevItem);
				continue;
			}
			if (prevItem) continue;
			let j = i + 1;
			while (j < tokens.length && ["ka", "ki", "ke"].includes(tokens[j])) j++;
			const nextItem = tokens[j] && itemFor(tokens[j])[0];
			if (nextItem && variantOf(tok, nextItem)) { out.push(tok); continue; }
			if (j > i + 1 && nextItem) { i = j - 1; continue; }
			if (tokens[i + 1] && itemFor(tokens[i + 1]).length) {
				i++;
				out.push(tokens[i]);
				continue;
			}
		}
		out.push(tok);
	}
	return out.join(" ");
}

export function processCommand(state, raw, {hasCustomerDetails = false, deviceCopy = null, currentDetails = null} = {}) {
	let s = stripBrands(withoutFillers(normalize(raw)));
	if (!state.pending && /\s+(wale|wali|wala)$/.test(s)) {
		const stripped = s.replace(/\s+(wale|wali|wala)$/, "");
		const looseItem = itemFor(stripped)[0];
		const loosePack = looseItem && catalogItems.find((i) => i.name === looseItem && !i.tombstoned)?.packs?.find((pk) => pk.kind === "loose");
		const packetExists = looseItem && packs(stripped).some((h) => catalog.some((c) => c.name === looseItem && c.kind !== "loose" && packMatches(c, h)));
		if (loosePack && !packetExists) s = stripped;
	}
	if (
		!s ||
		(/\b(aur|and|ke|ka|ki|wale|wali|kar)\s*$/.test(s) && !state.pending)
	)
		return unchanged(state, "Saaf nahi suna. Phir se boliye.");
	const requestedItems = packetRequests(s);
	const unsupported = requestedItems?.filter(item => !item.supported);
	if (unsupported?.length) {
		const summary = requestedItems.map(item => `${item.quantity} packet ${item.product}`).join(" aur ");
		const names = [...new Set(unsupported.map(item => item.product))].join(", ");
		const supported = [...new Set(requestedItems.filter(item => item.supported).map(item => itemFor(item.product)[0]))];
		const label = supported.length === 1 ? supported[0][0].toUpperCase() + supported[0].slice(1) : "Samaan";
		const prompt = supported.length ? ` ${label} ka pack size aur quantity dobara batayein.` : "";
		// OD-K add offer (T30): a single wholly-unsupported product ends in
		// an active ask, never a dead end; the flow exists (below), so the
		// ask is honest. Mixed supported+unsupported keeps today's prompt.
		const tombstonedOffer = unsupported.length === 1 && tombstonedNames().has(unsupported[0].product);
		if (tombstonedOffer)
			return {...unchanged(state, `${summary}. ${names[0].toLocaleUpperCase()}${names.slice(1)} catalog mein band hai. Koi badlav nahi hua.`), requestedItems, speech: `Yeh samaan catalog mein band hai. Koi badlav nahi hua. Samaan ka pack size aur quantity dobara batayein.`};
		const offer = !state.pending && unsupported.length === 1 && supported.length === 0 && requestedItems.length === 1;
		// Capture the pre-normalization Devanagari form at offer time (T33):
		// the decline turn's raw is just "nahi", so the form must ride the
		// pending for the note to speak in the local voice from day one.
		const offerDevanagari = offer
			? String(raw || "").split(/\s+/).find((token) => /[\u0900-\u097F]/.test(token) && normalize(token).split(" ").includes(unsupported[0].product)) || null
			: null;
		return {...unchanged(state, `${summary}. ${names[0].toLocaleUpperCase()}${names.slice(1)} catalog mein nahi hai.${prompt} Koi badlav nahi hua.${offer ? " Add kar dun?" : ""}`),
			...(offer ? {state: {...state, pending: {kind: "catalog-add", name: unsupported[0].product, quantity: unsupported[0].quantity, ...(offerDevanagari ? { devanagari: offerDevanagari } : {})}}} : {}),
			requestedItems,
			speech: `Yeh samaan catalog mein nahi hai. Koi badlav nahi hua. Samaan ka pack size aur quantity dobara batayein.${offer ? " Add kar dun?" : ""}`};
	}
	// Catalog-add flow (T30, OD-K): offer -> haan -> pack capture -> add ->
	// retry the original order. Cancel feeds the observations inbox via
	// `observed`; a fresh order abandons the offer and applies normally.
	if (state.pending?.kind === "catalog-add" || state.pending?.kind === "catalog-add-pack") {
		const pend = state.pending;
		if (/\b(cancel|radd|undo)\b/.test(s))
			return {state: {...state, pending: null}, reply: `Theek hai, add nahi kiya. ${pend.queued ? `${[].concat(pend.queued).join(" aur ")} bhi radd ho gaya. ` : ""}${readback(state.rows)}`, changed: false, observed: pend.name};
		if (pend.kind === "catalog-add") {
			// The natural decline word declines (with the inbox record) instead
			// of re-asking forever; an utterance naming an item is a fresh order.
			if (/\b(nahi|nahin|no)\b/.test(s) && !itemFor(s).length && !packs(s).length) {
				// A promotion decline keeps the note — it already exists; this
				// only abandons the add. The voice-offer decline below notes the
				// ask (T33): what was heard, never a structured order (finding
				// 157). The decline still feeds the observations inbox. Restock
				// drafts keep today's behaviour: the inbox record only. Cancel
				// above abandons the offer entirely.
				if (pend.notedId)
					return {state: {...state, pending: null}, reply: `Theek hai, add nahi kiya. ${readback(state.rows)}`, changed: false};
				if (state.id === "customer-draft")
					return declineToNote(state, pend, deviceCopy, currentDetails);
				return {state: {...state, pending: null}, reply: `Theek hai, add nahi kiya. ${pend.queued ? `${[].concat(pend.queued).join(" aur ")} bhi radd ho gaya. ` : ""}${readback(state.rows)}`, changed: false, observed: pend.name};
			}
			if (/\b(haan|ha|theek|thik|ok|okay)\b/.test(s) && !itemFor(s).length) {
				const packPending = {kind: "catalog-add-pack", name: pend.name, quantity: pend.quantity, ...(pend.notedId ? { notedId: pend.notedId } : {}), ...(pend.devanagari ? { devanagari: pend.devanagari } : {}), ...(pend.packValue ? { packValue: pend.packValue } : {})};
				// Sized teach: the pack was spoken in the original order —
				// complete the add on this same turn instead of re-asking.
				if (pend.packValue)
					return processCommand({...state, pending: packPending}, `${pend.packValue} gram`, {hasCustomerDetails, deviceCopy, currentDetails});
				return {state: {...state, pending: packPending}, reply: `Kitne gram wala pack ${pend.name} mein add karun?`, changed: false};
			}
			if (!itemFor(s).length && !packs(s).length)
				return unchanged(state, `${pend.name} catalog mein nahi hai. Add kar dun?`);
			// A fresh order abandons the offer and applies normally below.
			state = {...state, pending: null};
		} else {
			const packHits = packs(s);
			const freshUnsupported = packetRequests(s)?.some((i) => !i.supported);
			if (packHits.length === 1 && !itemFor(s).length && !freshUnsupported) {
				const packValue = packHits[0].value;
				let addedOk = false;
				try {
					addCatalogItem({name: pend.name, aliases: (() => { const parts = pend.name.split(/\s+/); const base = parts.length === 2 && catalogItems.find((i) => i.name === parts[1]); return base ? (base.aliases || []).map((a) => `${parts[0]} ${a}`) : []; })(), devanagari: /[\u0900-\u097F]/.test(pend.name) ? [pend.name] : [], provenance: "voice-add:2026-12-12", packs: [{id: `${pend.name}-${packValue}`, pack: packValue, unit: "g"}]});
					addedOk = true;
				} catch {
					addedOk = catalog.some((r) => r.id === `${pend.name}-${packValue}`) && !tombstonedNames().has(pend.name);
				}
				const retried = processCommand({...state, pending: null}, `${pend.name} ${packValue} gram ke ${pend.quantity} packet likho`, {hasCustomerDetails, deviceCopy, currentDetails});
				if (addedOk && retried.changed) {
					// Promotion (T33): the flow started from a noted row's own
					// affordance, so the note graduates into the structured row.
					if (!pend.notedId) return {...retried, catalogAdded: pend.name};
					const promoted = retried.state.rows.filter((row) => row.id !== pend.notedId);
					return {...retried,
						state: {...retried.state, rows: promoted, saved: recordMatches(promoted, currentDetails, deviceCopy)},
						reply: state.id === "customer-draft" ? `Customer draft mein ${readback(promoted)}` : `Sharma ji ke draft mein ${readback(promoted)}`,
						catalogAdded: pend.name};
				}
				if (retried.changed) return retried;
				return {...retried, reply: `${pend.name} add nahi ho paya. Koi badlav nahi hua.`, observed: pend.name};
			}
			if (itemFor(s).length || freshUnsupported) state = {...state, pending: null};
			else if (/\b(nahi|nahin|no)\b/.test(s) && !itemFor(s).length && !packs(s).length) {
				// T33: a pack-stage decline mirrors the offer stage — in customer
				// mode the ask survives as a noted row (originally heard
				// quantity); restock keeps the inbox record only. A promotion
				// decline keeps the existing note.
				if (pend.notedId)
					return {state: {...state, pending: null}, reply: `Theek hai, add nahi kiya. ${readback(state.rows)}`, changed: false};
				if (state.id === "customer-draft")
					return declineToNote(state, pend, deviceCopy, currentDetails);
				return {state: {...state, pending: null}, reply: `Theek hai, add nahi kiya. ${pend.queued ? `${[].concat(pend.queued).join(" aur ")} bhi radd ho gaya. ` : ""}${readback(state.rows)}`, changed: false, observed: pend.name};
			}
			else return unchanged(state, `Kitne gram wala pack ${pend.name} mein add karun?`);
		}
	}
	// Finding 159 queue half: a complete foreign order spoken during a
	// pending is held (never absorbed, never dropped) and applied right
	// after the pending resolves. Queueable means a dry run on a
	// pending-free clone would change rows and leave nothing pending.
	const queueable = (text) => {
		const dry = processCommand({...state, pending: null}, text, {hasCustomerDetails, deviceCopy, currentDetails});
		return dry.changed && !dry.state.pending ? text : null;
	};
	// Queued foreign orders APPEND (never overwrite): a second held order
	// must not silently drop the first. Single queue stays a plain string
	// (existing tests/fixtures pin that shape); 2+ become an array.
	const appendQueued = (pending, text) => {
		const all = [...[].concat(pending.queued || []), ...[].concat(text)];
		return { ...pending, queued: all.length === 1 ? all[0] : all };
	};
	const applyQueued = (resolvedState, queuedText, resolvedReply, originalRows) => {
		if (!queuedText) return null;
		let cur = resolvedState, reply = resolvedReply, last = null;
		let texts = [].concat(queuedText);
		while (texts.length) {
			const [text, ...rest] = texts;
			const retried = processCommand(cur, text, {hasCustomerDetails, deviceCopy, currentDetails});
			last = retried;
			cur = retried.state;
			reply = `${reply} ${retried.reply}`;
			if (cur.pending) {
				if (rest.length) cur = { ...cur, pending: appendQueued(cur.pending, rest) };
				break;
			}
			texts = rest;
		}
		return { ...last, state: cur, reply, changed: !sameRows(cur.rows, originalRows) };
	};
	// A foreign unsized MULTI order spoken over a pending (contains aur)
	// is held whole instead of hitting the generic guard below: dry-run
	// it pending-free; only a clean choose-pack-multi outcome queues.
	if (state.pending && /\b(?:aur|and)\b/.test(s) && !hasUnexpectedWords(s)) {
		const dry = processCommand({...state, pending: null}, s, {hasCustomerDetails, deviceCopy, currentDetails});
		if ((!dry.changed && dry.state.pending?.kind === "choose-pack-multi") || (dry.changed && !dry.state.pending)) {
			const foreign = dry.state.pending?.queue?.[0]?.name || dry.state.pending?.staged?.[0]?.name || dry.state.rows[0]?.name;
			const base = state.pending.kind === "choose-pack-multi" ? multiQuestion(state.pending)
				: state.pending.kind === "missing-quantity" ? `${packText(state.pending.item)} ${state.pending.item.name} ke kitne packet?`
				: packQuestion(state.pending.choices);
			return {state: {...state, pending: appendQueued(state.pending, s)}, reply: `${base} Phir ${foreign} batayein. Baad mein ${foreign} add hoga.`, changed: false};
		}
	}
	if (state.pending && (hasUnexpectedWords(s) || /\b(?:aur|and)\b/.test(s)))
		return unchanged(state, "Saaf nahi samajh aaya. Pehle draft ka jawab dobara batayein. Koi badlav nahi hua.");
	if (state.pending) {
		if (/\b(cancel|radd|undo)\b/.test(s)) {
			// Finding 166 seam: declining a catalog-add offer records the word
			// in the observations inbox; other pendings simply cancel.
			if (state.pending.kind === "catalog-add" || state.pending.kind === "catalog-add-pack")
				return {
					state: { ...state, pending: null },
					reply: "Theek hai, add nahi kiya. " + readback(state.rows),
					changed: false,
					observed: state.pending.name,
				};
			// Finding 174: cancelling must disclose a held foreign order —
			// "held, never dropped" (159) includes not dropping silently.
			const discarded = state.pending.queued ? [].concat(state.pending.queued) : [];
			return {
				state: { ...state, pending: null },
				reply: "Theek hai, badlav radd kiya. " + (discarded.length ? `${discarded.join(" aur ")} bhi radd ho gaya. ` : "") + readback(state.rows),
				changed: false,
			};
		}
		const p = packs(s),
			items = itemFor(s),
			qs = quantities(s, p);
		// T26 phase 1b queue: answers stage one item at a time in spoken
		// order; rows change only when the queue drains (one atomic apply).
		// Answer rules mirror choose-pack: numeric or relative pack,
		// extra-number refusal (128), foreign orders queue (159).
		if (state.pending.kind === "choose-pack-multi") {
			const current = state.pending.queue[0];
			if (!current)
				return { state: { ...state, pending: null }, reply: readback(state.rows), changed: false };
			const extraNumber = [...s.matchAll(/\b[\p{L}\p{N}]+\b/gu)].some(token =>
				numberToken.test(token[0]) && !p.some(pack => token.index >= pack.start && token.index < pack.end));
			const relativePack = !p.length && /\b(chhoti|chota)\b/.test(s)
				? Math.min(...current.choices.map((c) => c.pack))
				: !p.length && /\b(badi|bada)\b/.test(s)
					? Math.max(...current.choices.map((c) => c.pack))
					: null;
			const matches = relativePack !== null
				? current.choices.filter((c) => c.pack === relativePack)
				: current.choices.filter(
					(c) =>
						p.some((x) => packMatches(c, x)) &&
						(!items.length || (items.length === 1 && items[0] === c.name)),
				);
			if (matches.length !== 1 || extraNumber || (relativePack === null && p.length !== 1)) {
				if (items.length === 1 && items[0] !== current.name) {
					const queued = queueable(s);
					if (queued)
						return {state: {...state, pending: appendQueued(state.pending, queued)}, reply: `${multiQuestion(state.pending)} Phir ${items[0]} batayein. Baad mein ${items[0]} add hoga.`, changed: false};
					return unchanged(state, `${multiQuestion(state.pending)} Phir ${items[0]} batayein.`);
				}
				return unchanged(state, multiQuestion(state.pending));
			}
			const staged = [...state.pending.staged, { ...matches[0], quantity: current.quantity, seq: current.seq }];
			const queue = state.pending.queue.slice(1);
			if (queue.length) {
				const pending = { kind: "choose-pack-multi", staged, queue, ...(state.pending.queued ? { queued: state.pending.queued } : {}) };
				return { state: { ...state, pending }, reply: `Theek hai. ${multiQuestion(pending)}`, changed: false };
			}
			const rows = apply(state.rows, unstaged([...staged].sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0))));
			const resolvedState = { ...withRows(state, rows, deviceCopy, currentDetails), pending: null };
			const queuedResult = applyQueued(resolvedState, state.pending.queued, readback(rows), state.rows);
			if (queuedResult) return queuedResult;
			return { state: resolvedState, reply: readback(rows), changed: !sameRows(rows, state.rows) };
		}
		if (state.pending.kind === "choose-pack") {
			const extraNumber = [...s.matchAll(/\b[\p{L}\p{N}]+\b/gu)].some(token =>
				numberToken.test(token[0]) && !p.some(pack => token.index >= pack.start && token.index < pack.end));
			// Relative answers ("chhoti wali" / "badi wali") pick the smallest /
			// largest pending pack; only with no numeric pack also spoken.
			const relativePack = !p.length && /\b(chhoti|chota)\b/.test(s)
				? Math.min(...state.pending.choices.map((c) => c.pack))
				: !p.length && /\b(badi|bada)\b/.test(s)
					? Math.max(...state.pending.choices.map((c) => c.pack))
					: null;
			const matches = relativePack !== null
				? state.pending.choices.filter((c) => c.pack === relativePack)
				: state.pending.choices.filter(
					(c) =>
						p.some((x) => packMatches(c, x)) &&
						(!items.length || (items.length === 1 && items[0] === c.name)),
				);
			// Finding 128: an extra spoken quantity is refused in every answer
			// shape — the numeric path refused it, so the relative path must too.
			if (matches.length !== 1 || extraNumber || (relativePack === null && p.length !== 1)) {
				// Finding 159: an answer naming a different item is acknowledged,
				// never silently absorbed.
				if (items.length === 1 && !state.pending.choices.some((c) => c.name === items[0])) {
					const queued = queueable(s);
					if (queued)
						return {state: {...state, pending: appendQueued(state.pending, queued)}, reply: `${packQuestion(state.pending.choices)} Pehle ${state.pending.choices[0].name} batayein. Phir ${items[0]} batayein. Baad mein ${items[0]} add hoga.`, changed: false};
					return unchanged(
						state,
						`${packQuestion(state.pending.choices)} Pehle ${state.pending.choices[0].name} batayein. Phir ${items[0]} batayein.`,
					);
				}
				return unchanged(state, packQuestion(state.pending.choices));
			}
			const rows = apply(state.rows, [{ ...matches[0], quantity: state.pending.quantity }]);
			const resolvedState = {...withRows(state, rows, deviceCopy, currentDetails), pending: null};
			const queuedResult = applyQueued(resolvedState, state.pending.queued, readback(rows), state.rows);
			if (queuedResult) return queuedResult;
			return {
								state: resolvedState,
				reply: readback(rows),
				changed: !sameRows(rows, state.rows),
			};
			}
			if (state.pending.kind === "missing-quantity") {
			if (
				qs.length !== 1 ||
				p.length ||
				items.some((x) => x !== state.pending.item.name)
			) {
				// Finding 159: an answer naming a different item is acknowledged,
				// never silently absorbed. The pending survives and the user is
				// told what comes first.
				if (items.length === 1) {
					const queued = queueable(s);
					if (queued)
						return {state: {...state, pending: appendQueued(state.pending, queued)}, reply: `${packText(state.pending.item)} ${state.pending.item.name} ke kitne packet? Pehle ${state.pending.item.name} batayein. Phir ${items[0]} batayein. Baad mein ${items[0]} add hoga.`, changed: false};
					return unchanged(
						state,
						`${packText(state.pending.item)} ${state.pending.item.name} ke kitne packet? Pehle ${state.pending.item.name} batayein. Phir ${items[0]} batayein.`,
					);
				}
				return unchanged(
					state,
					`${packText(state.pending.item)} ${state.pending.item.name} ke kitne packet?`,
				);
			}
			const changes = [
				...state.pending.changes,
				{ ...state.pending.item, quantity: qs[0].value },
			];
			const rows = apply(state.rows, changes);
			const resolvedState = {...withRows(state, rows, deviceCopy, currentDetails), pending: null};
			const queuedResult = applyQueued(resolvedState, state.pending.queued, readback(rows), state.rows);
			if (queuedResult) return queuedResult;
			return {
				state: resolvedState,
				reply: readback(rows),
				changed: !sameRows(rows, state.rows),
			};
		}
	}
	const saveWords = new Set('save bachao bachaye sanchit draft order karo kar do please kripya ji theek hai hain'.split(' '));
	// Bare save phrases ("save karo", "save kar do") count too: every word is
	// a save word, so the utterance cannot be an item order in disguise. The
	// all-words check inside still refuses any mixed save+item utterance.
	if (
		/\b(save|bachao|bachaye|sanchit)\b/.test(s) &&
		(/\b(draft|order)\b/.test(s) || s.split(' ').every(word => saveWords.has(word)))
	) {
		if (s.split(' ').some(word => !saveWords.has(word)))
			return unchanged(state, 'Saaf nahi samajh aaya. Draft save karo kahiye. Koi badlav nahi hua.');
		if (!state.rows.length && !(state.id === 'customer-draft' && hasCustomerDetails))
			return unchanged(state, "Draft khaali hai. Pehle samaan batayein.");
		if (state.needsReadback)
			return unchanged(
				state,
				"Pehle draft sun lijiye. Phir draft save karo kahiye.",
			);
		return {
			state: { ...state, saved: true },
			reply: state.id === "customer-draft"
				? "Customer ka draft isi device par save ho gaya. Customer ko koi message nahi bheja."
				: "Samaan ki list isi device par save ho gayi. Sharma ji ko order nahi bheja.",
			save: true,
			changed: false,
		};
	}
	// Read the draft back on request: no state change, and hearing it counts
	// as the review the save gate asks for (app settles readback on playback).
	if (/^(?:(?:list|draft|order)\s+(?:sunao|padho|batao|dikhao)|kya hai (?:isme|inme)|isme kya hai)$/.test(s))
		return {state, reply: readback(state.rows), changed: false};
	if (/\b(haan|ha|theek|thik|ok|okay)\b/.test(s) && !itemFor(s).length)
		return unchanged(
			state,
			"Koi badlav nahi hua. Samaan batayein ya draft save karo kahiye.",
		);
	const p = packs(s),
		q = quantities(s, p),
		items = itemFor(s);
	// Product-gap grammar: anchored negation / draft-local voice remove /
	// relative add / fraction ask. Parsers return null on ambiguity and
	// execution falls through to the honest rejects below — never a guess.
	const negated = parseNegation(s, items);
	if (negated) {
		const itemRows = structuredRows(state.rows).filter((r) => r.name === negated.name && r.kind !== "return");
		const rejectNeg = () => unchanged(state, "Saaf nahi samajh aaya. Dobara batayein. Koi badlav nahi hua.");
		if (negated.packHit) {
			const row = itemRows.find((r) => packMatches(r, negated.packHit));
			if (!row || row.quantity !== negated.oldQty) return rejectNeg();
			const rows = state.rows.map((r) => rowKey(r) === rowKey(row) ? { ...r, quantity: negated.newQty } : r);
			return { state: withRows(state, rows, deviceCopy, currentDetails), reply: readback(rows), changed: !sameRows(rows, state.rows) };
		}
		const matched = itemRows.filter((r) => r.quantity === negated.oldQty);
		if (!matched.length) return rejectNeg();
		if (matched.length > 1)
			return {
				state: { ...state, pending: { kind: "choose-pack", choices: packetChoices(matched), quantity: negated.newQty } },
				reply: packQuestion(matched),
				changed: false,
			};
		const rows = state.rows.map((r) => rowKey(r) === rowKey(matched[0]) ? { ...r, quantity: negated.newQty } : r);
		return { state: withRows(state, rows, deviceCopy, currentDetails), reply: readback(rows), changed: !sameRows(rows, state.rows) };
	}
	const removal = parseVoiceRemove(s, items, state);
	if (removal) {
		if (!removal.keys.length)
			return unchanged(state, "Yeh samaan draft mein nahi hai. Pack size aur quantity batayein.");
		let next = state;
		for (const key of removal.keys) next = removeRow(next, key.split("|")[0], key);
		return { state: next, reply: readback(next.rows), changed: true };
	}
	const ret = parseReturn(s, items, p, q, raw);
	if (ret?.missingQty) return unchanged(state, "Kitne packet wapas?");
	if (ret?.missingPack)
		return unchanged(state, p.length === 1 ? "Yeh pack catalog mein nahi hai. Dobara batayein." : packQuestion(packetChoices(catalog.filter((c) => c.name === items[0]))));
	if (ret?.row) {
		const rows = apply(state.rows, [ret.row]);
		return { state: withRows(state, rows, deviceCopy, currentDetails), reply: readback(rows), changed: !sameRows(rows, state.rows) };
	}
	const relAdd = parseRelativeAdd(s, items);
	if (relAdd) {
		const applyAdd = (row) => {
			const newQty = row.quantity + relAdd.delta;
			if (newQty > 999) return null;
			const rows = state.rows.map((r) => rowKey(r) === rowKey(row) ? { ...r, quantity: newQty } : r);
			return { state: withRows(state, rows, deviceCopy, currentDetails), reply: readback(rows), changed: !sameRows(rows, state.rows) };
		};
		if (!relAdd.name) {
			const structured = structuredRows(state.rows).filter((r) => r.kind !== "return");
			if (structured.length !== 1) return unchanged(state, "Kaun sa samaan? Pehle samaan batayein.");
			return applyAdd(structured[0]) || unchanged(state, "Kaun sa samaan? Pehle samaan batayein.");
		}
		const itemRows = structuredRows(state.rows).filter((r) => r.name === relAdd.name && r.kind !== "return");
		if (relAdd.packHit) {
			const row = itemRows.find((r) => packMatches(r, relAdd.packHit));
			if (!row) return unchanged(state, "Yeh samaan draft mein nahi hai. Pack size aur quantity batayein.");
			return applyAdd(row) || unchanged(state, "Yeh samaan draft mein nahi hai. Pack size aur quantity batayein.");
		}
		if (itemRows.length === 1) return applyAdd(itemRows[0]) || unchanged(state, "Kaun sa samaan? Pehle samaan batayein.");
		if (itemRows.length > 1) return unchanged(state, `${packQuestion(itemRows)} Pehle pack batayein.`);
		return unchanged(state, "Yeh samaan draft mein nahi hai. Pack size aur quantity batayein.");
	}
	if (items.length === 1 && /\baadha\s+packets?\b/.test(s)) {
		// Half of a pack becomes loose weight when the reference pack is
		// unambiguous (explicit pack, or the item's only packet size) and
		// the half divides evenly by the loose step. Otherwise ask.
		const loosePack = catalogItems.find((i) => i.name === items[0] && !i.tombstoned)?.packs?.find((pk) => pk.kind === "loose");
		const singleChoice = p.length === 0 ? packetChoices(catalog.filter((c) => c.name === items[0])) : null;
		const ref = p.length === 1 ? { pack: p[0].value, unit: p[0].unit }
			: singleChoice?.length === 1 ? singleChoice[0] : null;
		if (loosePack && ref && ref.unit === "g" && Number.isInteger(ref.pack / 2)) {
			const step = loosePack.step || 500;
			const grams = ref.pack / 2;
			if (grams >= step && grams % step === 0) {
				const row = {id: loosePack.id, name: items[0], pack: loosePack.pack, unit: loosePack.unit, kind: "loose", step, quantity: grams / step};
				const rows = apply(state.rows, [row]);
				return { state: withRows(state, rows, deviceCopy, currentDetails), reply: state.id === "customer-draft" ? `Customer draft mein ${readback(rows)}` : `Sharma ji ke draft mein ${readback(rows)}`, changed: !sameRows(rows, state.rows) };
			}
		}
		return unchanged(state, "Kitne packet batayein.");
	}
	// Sized unknown-brand teach: "<brand> <known item> <pack> ke <n>
	// packet" offers the catalog-add with the pack already known, so
	// "haan" completes without re-asking the size. Canonical item token
	// only (alias second tokens teach via the count forms instead).
	const teachSized = (() => {
		if (items.length !== 1 || p.length !== 1 || q.length !== 1 || state.pending || p[0].unit !== "g") return null;
		const toks = s.split(" ");
		if (toks.length < 4) return null;
		const [brandTok, itemTok] = toks;
		if (itemTok !== items[0]) return null;
		if (brandTokens().has(brandTok) || allowedWords.has(brandTok) || fillers.has(brandTok) || numberToken.test(brandTok)) return null;
		if (catalogItems.some((i) => i.name === `${brandTok} ${itemTok}`)) return null;
		return { name: `${brandTok} ${itemTok}`, quantity: q[0].value, packValue: p[0].value };
	})();
	if (teachSized)
		return {...unchanged(state, `${teachSized.quantity} packet ${teachSized.name}. ${capitalize(teachSized.name)} catalog mein nahi hai. Koi badlav nahi hua. Add kar dun?`), state: {...state, pending: {kind: "catalog-add", name: teachSized.name, quantity: teachSized.quantity, packValue: teachSized.packValue}}};
	if (!items.length)
		return unchanged(
			state,
			`Koi order samajh nahi aaya. ${capitalize(catalogNames())} ka pack aur kitne packet batayein. Screen par list check karein. Koi badlav nahi hua.`,
		);
	// Reject unsupported products, supplier names and numbers rather than silently replacing them.
	if (hasUnexpectedWords(s))
		return unchanged(
			state,
			`Samaan samajh nahi aaya. ${capitalize(catalogNames())} ka pack aur quantity dobara batayein. Koi badlav nahi hua.`,
		);
	if (
		/\b(kar|karo|kardo|badlo|change|set)\b/.test(s) &&
		p.length === 0 &&
		q.length === 1 &&
		items.length === 1
	) {
		const choices = packetChoices(state.rows.filter((r) => r.name === items[0] && r.kind !== "return"));
		if (choices.length > 1)
			return {
				state: {
					...state,
					pending: { kind: "choose-pack", choices, quantity: q[0].value },
				},
				reply: packQuestion(choices),
				changed: false,
			};
		if (choices.length === 1) {
			const rows = state.rows.map((r) =>
				rowKey(r) === rowKey(choices[0]) ? { ...r, quantity: q[0].value } : r,
			);
			return {
				state: withRows(state, rows, deviceCopy, currentDetails),
				reply: readback(rows),
				changed: !sameRows(rows, state.rows),
			};
		}
		return unchanged(
			state,
			"Yeh samaan draft mein nahi hai. Pack size aur quantity batayein.",
		);
	}
	// Loose-by-weight orders (OD-A pick 3): a weight with no packet word
	// ("chini 2 kilo", "chini 500 gram") against an item that carries a
	// loose pack becomes that row, quantity counted in step units.
	// Any "packet" wording keeps the packet path below untouched.
	if (items.length === 1 && !/\b(packets?|packs?|pkt|wale|wali|wala)\b/.test(s)) {
		const loosePack = catalogItems.find((i) => i.name === items[0] && !i.tombstoned)?.packs?.find((pk) => pk.kind === "loose");
		if (loosePack) {
			// Compound weights SUM every mention ("1 kilo 500 gram" =
			// 1500 g) — never first-pair-only, and digit mentions are read
			// from raw so decimals survive normalize()'s token split
			// ("2.5 kilo" -> "2 5 kilo" must bind 2500, never 5000).
			// Word-number pairs (ek/dedh/aadha…) add their own mentions;
			// digit-token pairs are only counted when no raw digit
			// mention exists (avoids double-counting decimal splits).
			const step = loosePack.step || 500;
			let grams = null;
			const kiloWords = ["kilo", "kg", "kilogram", "किलो"];
			const rawDigits = String(raw).replace(/[०-९]/g, (c) => String("०१२३४५६७८९".indexOf(c))).toLowerCase();
			const digitMentions = [...rawDigits.matchAll(/(\d+(?:\.\d+)?)\s*(kilo|kg|kilogram|किलो|ग्राम|grams?|gm|g)(?![\p{L}\p{N}_])/gu)]
				.map((m) => parseFloat(m[1]) * (kiloWords.includes(m[2]) ? 1000 : 1));
			const toks = [...s.matchAll(/\b[\p{L}\p{N}]+\b/gu)];
			const wordPairs = [];
			const digitPairs = [];
			for (let i = 0; i < toks.length - 1; i++) {
				const tok = toks[i][0], unitWord = toks[i + 1][0];
				if ((numberToken.test(tok) || tok === "dedh" || tok === "aadha") && unitWord === "sau" && ["gram", "grams", "gm", "g"].includes(toks[i + 2]?.[0]))
					wordPairs.push(num(tok) * 100);
				const factor = kiloWords.includes(unitWord) ? 1000 : ["gram", "grams", "gm", "g"].includes(unitWord) ? 1 : null;
				if (factor === null) continue;
				if (/^\d+$/.test(tok)) digitPairs.push(num(tok) * factor);
				else if (numberToken.test(tok) || tok === "dedh" || tok === "aadha") wordPairs.push(num(tok) * factor);
			}
			const wordSum = wordPairs.reduce((a, b) => a + b, 0);
			if (digitMentions.length) grams = digitMentions.reduce((a, b) => a + b, 0) + wordSum;
			else if (digitPairs.length || wordPairs.length) grams = digitPairs.reduce((a, b) => a + b, 0) + wordSum;
			// No pack-hit fallback: a bare pack mention ("sau gram") without
			// an explicit weight amount stays a pack-size clarification,
			// never a silent loose order (pending-fuzz regression guard).
			if (grams !== null && grams >= step && grams % step === 0) {
				const row = {id: loosePack.id, name: items[0], pack: loosePack.pack, unit: loosePack.unit, kind: "loose", step, quantity: grams / step};
				const rows = apply(state.rows, [row]);
				return {
					state: withRows(state, rows, deviceCopy, currentDetails),
					reply: state.id === "customer-draft" ? `Customer draft mein ${readback(rows)}` : `Sharma ji ke draft mein ${readback(rows)}`,
					changed: !sameRows(rows, state.rows),
				};
			}
		}
	}
	if (!p.length) {
		// A complete packet request can carry its quantity through a size-only reply.
		// For several products, the user still needs to specify each product separately.
		if (requestedItems?.length === 1) {
			const choices = packetChoices(catalog.filter(item => item.name === items[0]));
			return {
				state: { ...state, pending: { kind: "choose-pack", choices, quantity: requestedItems[0].quantity } },
				reply: packQuestion(choices), changed: false,
			};
		}
		if (requestedItems) {
			// T26 phase 1b: several unsized items queue pack-by-pack instead
			// of rejecting. Duplicates still reject (planMulti null).
			const planned = planMulti(
				requestedItems.map((r) => ({ name: itemFor(r.product)[0], quantity: r.quantity, packHit: null })),
			);
			if (planned) {
				if (!planned.queue.length) {
					const rows = apply(state.rows, unstaged(planned.staged));
					return {
						state: withRows(state, rows, deviceCopy, currentDetails),
						changed: !sameRows(rows, state.rows),
						reply: state.id === "customer-draft"
							? `Customer draft mein ${readback(rows)}`
							: `Sharma ji ke draft mein ${readback(rows)}`,
					};
				}
				const pending = { kind: "choose-pack-multi", staged: planned.staged, queue: planned.queue };
				return { state: { ...state, pending }, reply: stagedPrefix(planned.staged) + multiQuestion(pending), changed: false, requestedItems };
			}
			return { ...unchanged(state, "Ek samaan ka pack size aur quantity dobara batayein. Ek ek samaan boliye."), requestedItems };
		}
		return unchanged(state, `Kaun sa pack size? ${packSizes()} batayein.`);
	}
	if (items.length > 1) {
		const multi = parseExplicitMulti(s);
		if (multi) {
			const changes = [];
			let valid = true;
			for (const part of multi) {
				const item = catalog.find((c) => c.name === part.name && packMatches(c, {value: part.pack, unit: part.unit}));
				if (!item || changes.some((x) => x.id === item.id)) { valid = false; break; }
				changes.push({ ...item, quantity: part.quantity });
			}
			if (valid) {
				const rows = apply(state.rows, changes);
				return {
					state: withRows(state, rows, deviceCopy, currentDetails),
					changed: !sameRows(rows, state.rows),
					reply: state.id === "customer-draft"
						? `Customer draft mein ${readback(rows)}`
						: `Sharma ji ke draft mein ${readback(rows)}`,
				};
			}
		}
		// T26 phase 1b: mixed sized + unsized clauses stage the sized ones
		// and queue questions for the rest; nothing applies until the
		// queue drains. Anything unparseable keeps the reject below.
		const planned = (() => {
			const partial = parseMultiClauses(s);
			return partial && planMulti(partial);
		})();
		if (planned) {
			if (!planned.queue.length) {
				const rows = apply(state.rows, unstaged(planned.staged));
				return {
					state: withRows(state, rows, deviceCopy, currentDetails),
					changed: !sameRows(rows, state.rows),
					reply: state.id === "customer-draft"
						? `Customer draft mein ${readback(rows)}`
						: `Sharma ji ke draft mein ${readback(rows)}`,
				};
			}
			const pending = { kind: "choose-pack-multi", staged: planned.staged, queue: planned.queue };
			return { state: { ...state, pending }, reply: stagedPrefix(planned.staged) + multiQuestion(pending), changed: false };
		}
		return unchanged(state, "Ek samaan aur uske pack aur quantity saaf batayein.");
	}
	if (p.length > 3 || q.length > p.length)
		return unchanged(
			state,
			"Ek samaan aur uske pack aur quantity saaf batayein.",
		);
	const name = items[0];
	const changes = [];
	let missing = null;
	for (let i = 0; i < p.length; i++) {
		const item = catalog.find((c) => c.name === name && packMatches(c, p[i]));
		if (!item || changes.some((x) => x.id === item.id))
			return unchanged(
				state,
				"Yeh pack catalog mein nahi hai. Dobara batayein.",
			);
		const boundary = p[i + 1]?.start ?? s.length;
		let candidates = q.filter(
			(x) => x.start >= p[i].end && x.start < boundary,
		);
		if (!candidates.length && p.length === 1 && q.length === 1 && q[0].end <= p[i].start) candidates = q;
		if (candidates.length > 1)
			return unchanged(state, "Quantity saaf nahi hai. Dobara batayein.");
		if (!candidates.length) {
			if (missing)
				return unchanged(state, "Pack aur quantity dobara batayein.");
			missing = item;
		} else changes.push({ ...item, quantity: candidates[0].value });
	}
	if (missing)
		return {
			state: {
				...state,
				pending: { kind: "missing-quantity", item: missing, changes },
			},
			reply: `${packText(missing)} ${missing.name} ke kitne packet?`,
			changed: false,
		};
	const rows = apply(state.rows, changes);
	// Finding 127: one computed flag. A literal `changed: true` here used to
	// shadow the comparison, so a verbatim restatement reported a change.
	return {
		state: withRows(state, rows, deviceCopy, currentDetails),
		changed: !sameRows(rows, state.rows),
		reply: state.id === "customer-draft"
			? `Customer draft mein ${readback(rows)}`
			: `Sharma ji ke draft mein ${readback(rows)}`,
	};
}
function apply(rows, changes) {
	const next = rows.map((x) => ({ ...x }));
	for (const c of changes) {
		const i = next.findIndex((x) => rowKey(x) === rowKey(c));
		if (i < 0) next.push(c);
		else next[i] = c;
	}
	return next;
}
export function acknowledgeReadback(state) {
	return { ...state, needsReadback: false };
}
// Explicit removal needs no speech and no clarification: the screen shows the
// result, and the draft becomes unsaved until the user saves it again.
export function removeRow(state, id, key) {
	const rows = state.rows.filter((row) => !(row.id === id && (!key || rowKey(row) === key)));
	return rows.length === state.rows.length ? state : { ...state, rows, pending: null, saved: false };
}
// A quantity corrected on screen follows the same rule as a spoken change: the
// badge compares the rows with the device copy, so a value corrected back to the
// stored one needs no new save. The copy is passed in, because it is storage
// state, not draft state. A clarification about the old value is stale. The pack
// size is not editable here, because it is a catalog row, not a free value.
export function setRowQuantity(state, id, quantity, deviceCopy = null, currentDetails = null, key) {
	if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) return state;
	const rows = state.rows.map((row) =>
		row.id === id && (!key || rowKey(row) === key) && row.quantity !== quantity ? { ...row, quantity } : row,
	);
	if (rows.every((row, index) => row === state.rows[index])) return state;
	return { ...state, rows, pending: null, saved: recordMatches(rows, currentDetails, deviceCopy) };
}
export function settleReadback(state, required, played) {
	return required && played ? acknowledgeReadback(state) : state;
}
export function validateSaved(value, expectedId = "sharma-draft") {
	if (
		!value ||
		value.id !== expectedId ||
		!Array.isArray(value.rows)
	)
		return null;
	// Structured rows stay bounded by the catalog; noted rows (T33) carry no
	// pack and bind no catalog id, so they get their own small bound instead.
	const structured = value.rows.filter((row) => row?.kind !== "noted");
	if (structured.length > catalog.length + 10) return null;
	if (value.rows.length - structured.length > 10) return null;
	const ids = new Set();
	const keys = new Set();
	let returnCount = 0;
	const RETURN_REASONS = ["damaged", "expired", "near-expiry", "unsold", "wrong-item", "short", "other"];
	for (const row of value.rows) {
		if (row?.kind === "noted") {
			if (
				typeof row.id !== "string" ||
				!row.id ||
				row.id.length > 100 ||
				ids.has(row.id) ||
				typeof row.name !== "string" ||
				!row.name ||
				row.name.length > 40 ||
				(row.quantity !== null && (!Number.isInteger(row.quantity) || row.quantity < 1 || row.quantity > 999)) ||
				(row.devanagari !== undefined && (typeof row.devanagari !== "string" || !row.devanagari || row.devanagari.length > 40))
			)
				return null;
			ids.add(row.id);
			continue;
		}
		const c = catalog.find((x) => x.id === row.id);
		if (row?.kind === "return") {
			returnCount++;
			const expiryOk = row.expiry === undefined || (typeof row.expiry === "string" && /^\d{4}-\d{2}-\d{2}$/.test(row.expiry) && (() => { const [y, mo, d] = row.expiry.split("-").map(Number); const dt = new Date(Date.UTC(y, mo - 1, d)); return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d; })());
			const batchOk = row.batch === undefined || (typeof row.batch === "string" && row.batch.length >= 1 && row.batch.length <= 40 && !/\s/.test(row.batch));
			if (
				!c || c.kind === "loose" || returnCount > 10 ||
				!RETURN_REASONS.includes(row.reason) || !batchOk || !expiryOk ||
				row.name !== c.name || row.pack !== c.pack || row.unit !== c.unit ||
				!Number.isInteger(row.quantity) || row.quantity < 1 || row.quantity > 999
			)
				return null;
			const key = rowKey(row);
			if (keys.has(key)) return null;
			keys.add(key);
			continue;
		}
		if (
			!c ||
			ids.has(row.id) ||
			row.name !== c.name ||
			row.pack !== c.pack ||
			row.unit !== c.unit ||
			(row.kind || undefined) !== (c.kind || undefined) ||
			!Number.isInteger(row.quantity) ||
			row.quantity < 1 ||
			row.quantity > 999
		)
			return null;
		ids.add(row.id);
	}
	return { id: value.id, rows: value.rows };
}
