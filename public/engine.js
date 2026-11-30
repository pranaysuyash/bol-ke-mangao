const catalog = [
	{ id: "chai-100", name: "chai", pack: 100, unit: "g" },
	{ id: "chai-500", name: "chai", pack: 500, unit: "g" },
	{ id: "chini-1000", name: "chini", pack: 1000, unit: "g" },
];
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
	सात: "saat",
	आठ: "aath",
	नौ: "nau",
	दस: "das",
	सौ: "sau",
	सो: "sau",
	पचास: "pachas",
	ग्राम: "gram",
	किलो: "kilo",
	चाय: "chai",
	नमक: "namak",
	चीनी: "chini",
	शक्कर: "chini",
	पैकेट: "packet",
	वाले: "wale",
	बाले: "wale",
	वाली: "wali",
	वाला: "wala",
	कर: "kar",
	लिखो: "likho",
	लिख: "likh",
	और: "aur",
	ड्राफ्ट: "draft",
	सेव: "save",
	रद्द: "cancel",
	शर्मा: "sharma",
	जी: "ji",
	ऑर्डर: "order",
	आर्डर: "order",
	के: "ke",
	का: "ka",
	की: "ki",
	में: "mein",
};
function normalize(input) {
	let s = String(input || "")
		.toLowerCase()
		.normalize("NFC")
		.replace(/[०-९]/g, (c) => String("०१२३४५६७८९".indexOf(c)));
	for (const [a, b] of Object.entries(hindi)) s = s.replaceAll(a, ` ${b} `);
	return s
		.replace(/\btín\b/g, "tin")
		.replace(/\bvali\b/g, "wali")
		.replace(/saugram/g, "sau gram")
		.replace(/sogram/g, "so gram")
		.replace(/\bchaay\b/g, "chai")
		.replace(/\bpaket\b/g, "packet")
		.replace(/\bliko\b/g, "likho")
		.replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
		.trim()
		.replace(/\s+/g, " ");
}
const numberToken =
	/^(\d+|ek|one|do|two|teen|tin|three|char|chaar|four|panch|paanch|five|che|chhe|six|saat|seven|aath|eight|nau|nine|das|ten)$/;
function num(s) {
	return /^\d+$/.test(s) ? Number(s) : words[s];
}
function itemFor(s) {
	const items = [];
	if (/\b(chai|tea)\b/.test(s)) items.push("chai");
	if (/\b(chini|cheeni|sugar|shakkar)\b/.test(s)) items.push("chini");
	return items;
}
// Only classify simple, complete quantity / packet / product clauses. Other
// wording remains unresolved rather than being guessed or partially applied.
function packetRequests(s) {
	const clauses = s.split(/\s+(?:aur|and)\s+/);
	if (!clauses.length || clauses.length > 4) return null;
	const parsed = clauses.map(clause => {
		const countFirst = clause.match(/^(?<count>\S+) packets? (?<product>[\p{L}\p{M}]{1,40})(?: likho)?$/u);
		const match = countFirst || clause.match(/^(?<product>[\p{L}\p{M}]{1,40})(?: ke)? (?<count>\S+) packets?(?: likho)?$/u);
		if (!match || !numberToken.test(match.groups.count)) return null;
		const quantity = num(match.groups.count);
		if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 999) return null;
		const {product} = match.groups;
		return {quantity, product, supported: itemFor(product).length === 1};
	});
	if (parsed.some(item => !item)) return null;
	return parsed;
}
const allowedWords = new Set((
	"sharma ji ke ka ki ko mein me order draft chai tea chini cheeni sugar shakkar likho likhna add jodo aur and wale wali wala kaise gram grams gm g kilo kilogram kg packet packets pack packs pkt kar karo kardo badlo badal do change set please mujhe chahiye chahie de dena dijiye rakh lo likh haan ha theek thik okay ok cancel radd undo 100 500 1000 sau so hundred five panch paanch 1 ek one " +
	Object.keys(words).join(" ")
).split(" "));
function hasUnexpectedWords(s) {
	return s.split(" ").some(x => !allowedWords.has(x) && !/^\d+$/.test(x));
}
function packs(s) {
	const hits = [];
	const re =
		/\b(?:(?:5|five|panch|paanch)\s*(?:sau|so|hundred)|500|(?:1|one|ek)\s*(?:kilo|kg|kilogram)|1000|(?:sau|so|hundred)|100)\s*(?:g|gm|gram|grams|kilo|kg|kilogram)?\b/g;
	let m;
	while ((m = re.exec(s))) {
		const t = m[0];
		let value = /\b(1000|kilo|kg|kilogram)\b/.test(t)
			? 1000
			: /\b(500|five|panch|paanch|5)\b/.test(t)
				? 500
				: 100;
		hits.push({ value, start: m.index, end: re.lastIndex });
	}
	return hits;
}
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
function packQuestion(choices) {
	return choices.map(c => c.pack === 1000 ? "1 kilo wale" : `${c.pack} gram wale`).join(" ya ") + "?";
}
function readback(rows) {
	return rows.length
		? rows
				.map(
					(r) =>
						`${r.pack === 1000 ? "1 kilo" : r.pack + " gram"} ${r.name} ke ${r.quantity} packet`,
				)
				.join(", ") + "."
		: "Draft abhi khaali hai.";
}
const unchanged = (state, reply) => ({ state, reply, changed: false });
export function initialState(saved, mode = "restock") {
	return {
		rows: saved?.rows || [],
		pending: null,
		needsReadback: false,
		id: saved?.id || (mode === "customer" ? "customer-draft" : "sharma-draft"),
		saved: !!saved,
	};
}
export function processCommand(state, raw, {hasCustomerDetails = false} = {}) {
	const s = normalize(raw);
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
		return {...unchanged(state, `${summary}. ${names[0].toLocaleUpperCase()}${names.slice(1)} catalog mein nahi hai.${prompt} Koi badlav nahi hua.`),
			requestedItems,
			speech: "Yeh samaan catalog mein nahi hai. Koi badlav nahi hua. Samaan ka pack size aur quantity dobara batayein."};
	}
	if (state.pending && (hasUnexpectedWords(s) || /\b(?:aur|and)\b/.test(s)))
		return unchanged(state, "Saaf nahi samajh aaya. Pehle draft ka jawab dobara batayein. Koi badlav nahi hua.");
	if (state.pending) {
		if (/\b(cancel|radd|undo)\b/.test(s))
			return {
				state: { ...state, pending: null },
				reply: "Theek hai, badlav radd kiya. " + readback(state.rows),
				changed: false,
			};
		const p = packs(s),
			items = itemFor(s),
			qs = quantities(s, p);
		if (state.pending.kind === "choose-pack") {
			const extraNumber = [...s.matchAll(/\b[\p{L}\p{N}]+\b/gu)].some(token =>
				numberToken.test(token[0]) && !p.some(pack => token.index >= pack.start && token.index < pack.end));
			const matches = state.pending.choices.filter(
				(c) =>
					p.some((x) => x.value === c.pack) &&
					(!items.length || (items.length === 1 && items[0] === c.name)),
			);
			if (matches.length !== 1 || p.length !== 1 || extraNumber)
				return unchanged(state, packQuestion(state.pending.choices));
			const rows = apply(state.rows, [{ ...matches[0], quantity: state.pending.quantity }]);
			return {
				state: {
					...state,
					rows,
					pending: null,
					needsReadback: true,
					saved: false,
				},
				reply: readback(rows),
				changed: true,
			};
		}
		if (state.pending.kind === "missing-quantity") {
			if (
				qs.length !== 1 ||
				p.length ||
				items.some((x) => x !== state.pending.item.name)
			)
				return unchanged(
					state,
					`${state.pending.item.pack === 1000 ? "1 kilo" : state.pending.item.pack + " gram"} ${state.pending.item.name} ke kitne packet?`,
				);
			const changes = [
				...state.pending.changes,
				{ ...state.pending.item, quantity: qs[0].value },
			];
			const rows = apply(state.rows, changes);
			return {
				state: {
					...state,
					rows,
					pending: null,
					needsReadback: true,
					saved: false,
				},
				reply: readback(rows),
				changed: true,
			};
		}
	}
	if (
		/\b(save|bachao|bachaye|sanchit)\b/.test(s) &&
		/\b(draft|order)\b/.test(s)
	) {
		const saveWords = new Set('save bachao bachaye sanchit draft order karo kar do please ji'.split(' '));
		if (s.split(' ').some(word => !saveWords.has(word)))
			return unchanged(state, 'Saaf nahi samajh aaya. Koi badlav nahi hua.');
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
	if (/\b(haan|ha|theek|thik|ok|okay)\b/.test(s) && !itemFor(s).length)
		return unchanged(
			state,
			"Koi badlav nahi hua. Samaan batayein ya draft save karo kahiye.",
		);
	const p = packs(s),
		q = quantities(s, p),
		items = itemFor(s);
	if (!items.length)
		return unchanged(
			state,
			"Koi order samajh nahi aaya. Chai ya chini ka pack aur kitne packet batayein.",
		);
	// Reject unsupported products, supplier names and numbers rather than silently replacing them.
	if (hasUnexpectedWords(s))
		return unchanged(
			state,
			"Samaan samajh nahi aaya. Chai ya chini ka pack aur quantity dobara batayein.",
		);
	if (
		/\b(kar|karo|kardo|badlo|change|set)\b/.test(s) &&
		p.length === 0 &&
		q.length === 1 &&
		items.length === 1
	) {
		const choices = state.rows.filter((r) => r.name === items[0]);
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
				r.id === choices[0].id ? { ...r, quantity: q[0].value } : r,
			);
			return {
				state: { ...state, rows, needsReadback: true, saved: false },
				reply: readback(rows),
				changed: true,
			};
		}
		return unchanged(
			state,
			"Yeh samaan draft mein nahi hai. Pack size aur quantity batayein.",
		);
	}
	if (!p.length) {
		// A complete packet request can carry its quantity through a size-only reply.
		// For several products, the user still needs to specify each product separately.
		if (requestedItems?.length === 1) {
			const choices = catalog.filter(item => item.name === items[0]);
			return {
				state: { ...state, pending: { kind: "choose-pack", choices, quantity: requestedItems[0].quantity } },
				reply: packQuestion(choices), changed: false,
			};
		}
		if (requestedItems) {
			return { ...unchanged(state, "Ek samaan ka pack size aur quantity dobara batayein."), requestedItems };
		}
		return unchanged(state, "Kaun sa pack size? 100 gram, 500 gram ya 1 kilo batayein.");
	}
	if (p.length > 3 || q.length > p.length || items.length > 1)
		return unchanged(
			state,
			"Ek samaan aur uske pack aur quantity saaf batayein.",
		);
	const name = items[0];
	const changes = [];
	let missing = null;
	for (let i = 0; i < p.length; i++) {
		const item = catalog.find((c) => c.name === name && c.pack === p[i].value);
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
			reply: `${missing.pack === 1000 ? "1 kilo" : missing.pack + " gram"} ${missing.name} ke kitne packet?`,
			changed: false,
		};
	const rows = apply(state.rows, changes);
	return {
		state: { ...state, rows, needsReadback: true, saved: false },
		reply: state.id === "customer-draft"
			? `Customer draft mein ${readback(rows)}`
			: `Sharma ji ke draft mein ${readback(rows)}`,
		changed: true,
	};
}
function apply(rows, changes) {
	const next = rows.map((x) => ({ ...x }));
	for (const c of changes) {
		const i = next.findIndex((x) => x.id === c.id);
		if (i < 0) next.push(c);
		else next[i] = c;
	}
	return next;
}
export function acknowledgeReadback(state) {
	return { ...state, needsReadback: false };
}
export function settleReadback(state, required, played) {
	return required && played ? acknowledgeReadback(state) : state;
}
export function validateSaved(value, expectedId = "sharma-draft") {
	if (
		!value ||
		value.id !== expectedId ||
		!Array.isArray(value.rows) ||
		value.rows.length > 3
	)
		return null;
	const ids = new Set();
	for (const row of value.rows) {
		const c = catalog.find((x) => x.id === row.id);
		if (
			!c ||
			ids.has(row.id) ||
			row.name !== c.name ||
			row.pack !== c.pack ||
			row.unit !== c.unit ||
			!Number.isInteger(row.quantity) ||
			row.quantity < 1 ||
			row.quantity > 999
		)
			return null;
		ids.add(row.id);
	}
	return { id: value.id, rows: value.rows };
}
