// The page must stay readable and touchable as it changes. These checks read
// the stylesheet as the contract, so a new colour or a removed hit-area rule
// fails here instead of on a dim phone at a counter.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const css = await readFile(new URL("../public/style.css", import.meta.url), "utf8");

// Every surface a text token can sit on. Keep this list with the page: a new
// background colour belongs here as well as in the stylesheet.
const surfaces = {
	page: "#f7f5ee",
	card: "#fffefa",
	example: "#f7f7ee",
	reply: "#edf5ed",
	orders: "#f8faf5",
	supplier: "#f0efe6",
	badge: "#f4f0e6",
	pressedMode: "#e5f0e5",
	error: "#fff1e8",
};

// Colours that used to carry helper text. They measured 2.1:1-4.2:1, so they
// must not come back as an ad-hoc value outside the token block.
const retiredMutedColors = [
	"#738079", "#728078", "#6c7971", "#8a9489", "#89928a", "#8a958d",
	"#87928a", "#8b988d", "#65766c", "#839088", "#839087", "#89968c",
	"#a3ada2", "#9b774e",
];

function channel(value) {
	const v = value / 255;
	return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
	const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
	return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a, b) {
	const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (high + 0.05) / (low + 0.05);
}

function token(name) {
	const value = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1];
	assert.ok(value, `style.css must declare --${name}`);
	return value.toLowerCase();
}

test("muted text reaches 4.5:1 on every surface", () => {
	for (const name of ["muted", "muted-strong"]) {
		const color = token(name);
		for (const [surface, hex] of Object.entries(surfaces)) {
			const ratio = contrast(color, hex);
			assert.ok(
				ratio >= 4.5,
				`--${name} ${color} on ${surface} ${hex} is ${ratio.toFixed(2)}:1, needs 4.5:1`,
			);
		}
	}
});

test("main text reaches 7:1 on the page and the card", () => {
	const ink = token("ink");
	assert.ok(contrast(ink, surfaces.page) >= 7);
	assert.ok(contrast(ink, surfaces.card) >= 7);
});

test("no retired low-contrast colour returns outside the token block", () => {
	const outsideTokens = css.slice(css.indexOf("}", css.indexOf(":root")));
	for (const hex of retiredMutedColors) {
		assert.ok(!outsideTokens.toLowerCase().includes(hex), `${hex} is retired; use var(--muted)`);
	}
});

test("one base rule gives every control a 44 px hit area", () => {
	assert.match(
		css,
		/button,\s*\n\s*select,\s*\n\s*textarea,\s*\n\s*summary,\s*\n\s*input:not\(\[type="checkbox"\]\):not\(\[type="radio"\]\)\s*\{\s*min-height:\s*44px;/
	);
});

test("a checkbox takes its hit area from the label, not from the box", () => {
	assert.match(css, /label:has\(input\[type="checkbox"\]\)[\s\S]{0,120}min-height:\s*44px;/);
	const box = css.match(/input\[type="checkbox"\],\s*\n\s*input\[type="radio"\]\s*\{([^}]*)\}/)?.[1] ?? "";
	assert.doesNotMatch(box, /min-height/);
});

test("one focus-visible rule covers every control", () => {
	assert.match(css, /:where\(a, button, select, input, textarea, summary, \[tabindex\]\):focus-visible\s*\{\s*\n\s*outline:\s*2px solid/);
});

// Finding 193: the 86 contract must cover the post-December surfaces. The
// request-summary panel is a new surface; the pack chip and the row/noted
// pill borders are control boundaries, which WCAG 1.4.11 holds to 3:1.
// Council 5's Access seat measured #bfa780 at 2.10:1 and #d8ded2 at 1.36:1.
test("new surfaces and the token block stay in step (finding 193)", () => {
	const withSummary = { ...surfaces, requestSummary: "#faf3e5" };
	for (const name of ["muted", "muted-strong"]) {
		const color = token(name);
		for (const [surface, hex] of Object.entries(withSummary)) {
			const ratio = contrast(color, hex);
			assert.ok(ratio >= 4.5, `--${name} ${color} on ${surface} ${hex} is ${ratio.toFixed(2)}:1, needs 4.5:1`);
		}
	}
});

test("post-December text colors measure at least 4.5:1 on their surfaces (finding 193)", () => {
	const pairs = [
		// [color, surface, where]
		["#33473a", "#fffefa", "draft-status bar text"],
		["#185c45", "#fffefa", "draft-status link / row-add / pressed mode"],
		["#405b4b", "#f7f5ee", "mode picker unpressed"],
		["#7a3f2c", "#fffefa", "subtle destructive buttons"],
		["#64451f", "#faf3e5", "request-summary text"],
		["#694c29", "#faf3e5", "request-summary quantity"],
		["#60431c", "#faf3e5", "pack chip text"],
		["#40514a", "#fffefa", "undo-row text"],
		["#225d46", "#fffefa", "customer-choice chip text"],
	];
	for (const [color, surface, where] of pairs) {
		const ratio = contrast(color, surface);
		assert.ok(ratio >= 4.5, `${where}: ${color} on ${surface} is ${ratio.toFixed(2)}:1, needs 4.5:1`);
	}
});

test("control boundaries reach 3:1 non-text contrast (finding 193)", () => {
	// The literal must stay in style.css — a revert to the old muted values
	// (#bfa780 / #d8ded2) fails both this presence check and the ratio check.
	const boundaries = [
		// [css color literal, surfaces it sits on, what it bounds]
		["#96702e", ["#faf3e5"], "pack chip border"],
		["#7d8f7a", ["#fffefa", "#faf3e5"], "row / noted-tag pill borders"],
	];
	for (const [color] of boundaries) {
		assert.ok(css.toLowerCase().includes(color), `${color} must be declared in style.css`);
	}
	for (const [color, surfacesFor, where] of boundaries) {
		for (const surface of surfacesFor) {
			const ratio = contrast(color, surface);
			assert.ok(ratio >= 3, `${where}: ${color} on ${surface} is ${ratio.toFixed(2)}:1, needs 3:1 non-text`);
		}
	}
});
