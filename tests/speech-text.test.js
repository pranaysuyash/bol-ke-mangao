import { test } from "node:test";
import assert from "node:assert/strict";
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
		"Koi order samajh nahi aaya. Chai ya chini ka pack aur kitne packet batayein.",
		"Saaf nahi suna. Phir se boliye.",
		"Theek hai, badlav radd kiya. Draft abhi khaali hai.",
		"100 gram chai ke kitne packet?",
		"Draft khaali hai. Pehle samaan batayein.",
		"Pehle draft sun lijiye. Phir draft save karo kahiye.",
		"Koi badlav nahi hua. Samaan batayein ya draft save karo kahiye.",
		"Samaan samajh nahi aaya. Chai ya chini ka pack aur quantity dobara batayein.",
		"Yeh samaan draft mein nahi hai. Pack size aur quantity batayein.",
		"Kaun sa pack size? 100 gram, 500 gram ya 1 kilo batayein.",
		"Ek samaan aur uske pack aur quantity saaf batayein.",
		"Yeh pack catalog mein nahi hai. Dobara batayein.",
		"Quantity saaf nahi hai. Dobara batayein.",
		"Pack aur quantity dobara batayein.",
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
