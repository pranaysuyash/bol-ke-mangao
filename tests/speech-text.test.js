import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { languageMark, toHindiSpeech } from "../public/speech-text.js";
import { initialState, processCommand, acknowledgeReadback, catalog } from "../public/engine.js";
// A reply that names the catalog must stay speakable. Input synonyms are not
// spoken, so only catalog names need a Devanagari entry. A new SKU fails here
// until its word is added, which is the documented rule for the output table.
test("every catalog name has a Hindi voice word", () => {
  for (const name of new Set(catalog.map((item) => item.name)))
    assert.ok(toHindiSpeech(name), `add a Devanagari word for ${name} to speech-text.js`);
});
test("actual save confirmations are fully mapped to Hindi speech", () => {
  const restock = acknowledgeReadback(processCommand(initialState(), 'chai 100 gram 4 packet').state);
  const customer = initialState(null, 'customer');
  assert.equal(toHindiSpeech(processCommand(restock, 'draft save karo').reply), 'सामान की लिस्ट इसी डिवाइस पर सेव हो गई. शर्मा जी को ऑर्डर नहीं भेजा.');
  assert.equal(toHindiSpeech(processCommand(customer, 'draft save karo', {hasCustomerDetails:true}).reply), 'कस्टमर का ड्राफ्ट इसी डिवाइस पर सेव हो गया. कस्टमर को कोई मैसेज नहीं भेजा.');
});
test("Hindi speech keeps quantities and pack sizes in order", () => {
	assert.equal(
		toHindiSpeech(
			"Sharma ji ke draft mein 100 gram chai ke 4 packet, 500 gram chai ke 2 packet.",
		),
		"शर्मा जी के ड्राफ्ट में 100 ग्राम चाय के 4 पैकेट, 500 ग्राम चाय के 2 पैकेट.",
	);
});
test("clarification and save are explicit", () => {
	assert.equal(
		toHindiSpeech("100 gram wale ya 500 gram wale?"),
		"100 ग्राम वाले या 500 ग्राम वाले?",
	);
	assert.equal(
		toHindiSpeech("Draft save ho gaya. Sharma ji ko kuch nahi bheja."),
		"ड्राफ्ट सेव हो गया. शर्मा जी को कुछ नहीं भेजा.",
	);
});
test("unknown app wording falls back instead of guessing", () => {
	assert.equal(toHindiSpeech("unknown brand 3 packet"), null);
});

test("all app messages used for uncertainty are supported by Hindi voice", () => {
	const messages = [
		"Naam ya note alag batayein. Koi badlav nahi hua.",
		"Yeh samaan catalog mein nahi hai. Koi badlav nahi hua. Samaan ka pack size aur quantity dobara batayein.",
		"4 packet chai aur 3 packet namak. Namak catalog mein nahi hai. Chai ka pack size aur quantity dobara batayein. Koi badlav nahi hua.",
		"Koi order samajh nahi aaya. Chai ya chini ka pack aur kitne packet batayein. Screen par list check karein. Koi badlav nahi hua.",
		"Saaf nahi suna. Phir se boliye.",
		"Theek hai, badlav radd kiya. Draft abhi khaali hai.",
		"100 gram chai ke kitne packet?",
		"Draft khaali hai. Pehle samaan batayein.",
		"Pehle draft sun lijiye. Phir draft save karo kahiye.",
		"Koi badlav nahi hua. Samaan batayein ya draft save karo kahiye.",
		"Samaan samajh nahi aaya. Chai ya chini ka pack aur quantity dobara batayein. Koi badlav nahi hua.",
		"Ek samaan ka pack size aur quantity dobara batayein. Ek ek samaan boliye.",
		// T26 multi-queue replies: auto-staged prefix + pack question, staged ack.
		"Chini 1 kilo hai. 100 gram wale ya 250 gram wale ya 500 gram wale? Pehle chai batayein.",
		"Theek hai. 100 gram wale ya 250 gram wale ya 500 gram wale? Pehle chai batayein.",
		"Saaf nahi samajh aaya. Draft save karo kahiye. Koi badlav nahi hua.",
		"Saaf nahi samajh aaya. Pehle draft ka jawab dobara batayein. Koi badlav nahi hua.",
		"Theek hai, add nahi kiya. 500 gram namak ke 2 packet.",
		"Chai 100 gram ke 4 packet likho. Phir chini batayein. Baad mein chini add hoga.",
		"Namak add nahi ho paya. Koi badlav nahi hua.",
		"Add kar dun?",
		"100 gram wale ya 500 gram wale? Pehle chai batayein. Phir chini batayein.",
		"100 gram chai ke kitne packet? Pehle chai batayein. Phir chini batayein.",
		"Yeh samaan draft mein nahi hai. Pack size aur quantity batayein.",
		"Kaun sa pack size? 100 gram, 500 gram ya 1 kilo batayein.",
		"Ek samaan aur uske pack aur quantity saaf batayein.",
		"Yeh pack catalog mein nahi hai. Dobara batayein.",
		// Finding 172: the help reply is the onboarding surface — a struggling
		// user hears it through the degraded browser voice unless it maps.
		"Bolo jaise: chai 100 gram ke 4 packet likho. Draft sunne ke liye bolo: list sunao. Save ke liye bolo: save karo.",
		"Quantity saaf nahi hai. Dobara batayein.",
		"Pack aur quantity dobara batayein.",
		// T33 noted-row limit: honest refusal keeps to the voice map (full joined the map).
		"Note list full hai. Koi badlav nahi hua.",
	];
	for (const message of messages) assert.ok(toHindiSpeech(message), message);
});

test("runtime text gets the language mark that a reader needs", () => {
  assert.equal(languageMark("चाय सौ ग्राम"), "hi");
  assert.equal(languageMark("Draft save ho gaya."), "hi-Latn");
  assert.equal(languageMark("Draft not saved. Check device storage."), null);
  assert.equal(languageMark("100 gram chai ke 2 packet"), "hi-Latn");
  assert.equal(languageMark(""), null);
  assert.equal(languageMark(null), null);
});

 test("customer reply and save use the local Hindi voice", () => {
  assert.ok(toHindiSpeech("Customer draft mein 100 gram chai ke 2 packet."));
  assert.equal(toHindiSpeech("Draft save ho gaya. Kisi ko kuch nahi bheja."), "ड्राफ्ट सेव हो गया. किसी को कुछ नहीं भेजा.");
 });

// Finding 168 (OD-L option (a)): the runtime catalog's captured Devanagari
// forms fill the voice map. Static curated words keep priority, so a runtime
// form can never replace a hand-checked pronunciation.
test("runtime vocabulary fills the voice map without weakening static words", () => {
  assert.equal(toHindiSpeech("besan ke 2 packet"), null);
  assert.equal(toHindiSpeech("besan ke 2 packet", { besan: "बेसन" }), "बेसन के 2 पैकेट");
  assert.equal(toHindiSpeech("chai ke 2 packet", { chai: "kuch aur" }), "चाय के 2 पैकेट");
});

// The wiring pin: every reply-path call site must pass the runtime forms, or
// a grown catalog silently demotes replies to the browser voice again.
test("reply path passes runtime catalog words to the voice map (finding 168 wiring)", () => {
  const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
  assert.ok(app.includes("spokenCatalogWords()"), "app.js must derive runtime spoken words from the catalog");
  assert.ok(app.includes("toHindiSpeech(speechText, catalogWords)"), "reply() must map with the runtime forms");
  assert.ok(app.includes("toHindiSpeech(result.reply, catalogWords)"), "handle() must map with the runtime forms");
});
