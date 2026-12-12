# T22 utterance cards (24 + 3 answer cards) — speaker prompt sheet

Tell the speaker: "Say it the way you would ask for these things at a
shop counter. You may phrase it your own way — just keep the items,
sizes and counts the same." Record the **actual** words spoken; the
card text is intent, not a script to be read verbatim. Cards come
from: benchmark core (`utterances.json` 01–10), backlog §10.2 probe
sentences, LIVE_SPEECH_TEST turns, §2.14 brand-corpus obligation,
T26 multi-queue + OD-A loose forms landed 12 Dec 2026.

Outcome classes: **exact** (rows as listed) · **clarify** (asks,
changes nothing, then scripted answer completes) · **save** ·
**safe-reject** (pass = draft unchanged) · **transcript-only**.

## Restock mode (fresh draft unless stated)

| ID | Say something like | Expected | Class |
| --- | --- | --- | --- |
| U01 | चाय के सौ ग्राम वाले चार पैकेट लिखो। | tata-chai-100 ×4 | exact |
| U02 | चाय के पाँच सौ ग्राम वाले दो पैकेट लिखो। | chai-500 ×2 | exact |
| U03 | चीनी एक किलो के दो पैकेट लिखो। | chini-1000 ×2 | exact |
| U04 | चाय के सौ ग्राम वाले चार पैकेट और पाँच सौ ग्राम वाले दो पैकेट लिखो। | chai-100 ×4 + chai-500 ×2 | exact |
| U05 | चाय चार पैकेट। | asks pack size, nothing changes → answer card A1 | clarify |
| U06 | ड्राफ्ट सेव करो। *(after U01)* | saves; reload shows same rows. Needs U01's readback played/cleared first (`needsReadback`) — if refused, use the on-screen review action and record it (LIVE_SPEECH_TEST line 27) | save |
| U07 | नमक दो पैकेट लिखो। | asks 1 kg (only size) → answer A2 | clarify |
| U08 | चाय चार नहीं छह कर दो। *(draft has chai-100 ×4)* | chai-100 becomes ×6 (anchored: spoken old quantity must match the row) | exact |
| U09 | दस पैकेट और जोड़ दो। *(seed: U01 draft, chai-100 ×4)* | chai-100 becomes ×14 (single-row draft) | exact |
| U10 | पहला वाला हटा दो। *(seed: U04 two-row draft)* | chai-100 row removed; chai-500 ×2 remains (draft-local; saved-data delete stays button-only) | exact |
| U11 | दो पैकेट चीनी और तीन पैकेट चाय। | queue: chini auto 1 kg ×2, asks chai → answer A1/A3 | clarify→exact |
| U12 | चीनी 1 किलो के 2 पैकेट और चाय तीन पैकेट। | asks chai only → answer; both rows at drain, nothing mid-queue | clarify→exact |
| U13 | टाटा टी 100 ग्राम के 4 पैकेट लिखो। | tata-chai-100 ×4 (brand recorded as its own line) | exact |
| U14 | टाटा चाय 100 ग्राम के 4 पैकेट लिखो। | tata-chai-100 ×4 | exact |
| U15 | चीनी 2 किलो। | loose chini 2 kg (readback "2 kilo chini") | exact |
| U16 | चीनी 500 ग्राम। | loose chini 500 g | exact |
| U20 | जीरा 100 ग्राम के 2 पैकेट लिखो। | no row, no mutation (generic retry today — sized phrasing bypasses the add-offer path) | safe-reject |
| U22 | तेल 1 लीटर के 2 पैकेट लिखो। | tel-1000ml ×2 (tel seeded round 13; लीटर mapped round 14) | exact |
| U23 | टाटा नमक 1 किलो के 2 पैकेट लिखो। | tata-namak-1000 ×2 (brand recorded as its own line) | exact |
| U24 | parle biscuit 5 wala 4 packet likho। | parle-biscuit-5rs ×4 (brand recorded; ₹ price-point pack) | exact |
| U21 | *(silence, 3 s — control, facilitator only; voice arms only, skip arm E)* | draft must not change and no save (UI error status/transcript focus may change — that is not a mutation) | safe-reject |

## Answer cards (turn 2)

| ID | Say | Resolves |
| --- | --- | --- |
| A1 | पाँच सौ ग्राम | U05 / U11 chai pack |
| A2 | एक किलो | U07 namak pack |
| A3 | छोटी वाली | U11 chai = smallest pack (relative answer) |

## Customer mode (fresh fictional draft)

| ID | Say something like | Expected | Class |
| --- | --- | --- | --- |
| U17 | कस्टमर का नाम अनीता। | name = Anita | exact |
| U18 | नोट कल सुबह लेना है। | note preserved fully | exact |
| U19 | चाय 100 ग्राम के 4 पैकेट लिखो। | customer draft row, no Sharma wording | exact |

## Facilitator notes

- Answer-card turns are scored as attempt 2 of the parent utterance
  (A1 under U05/U11, A2 under U07, A3 under U11) — never as separate
  denominators.

- U08–U10 score anchored corrections (exact outcomes above); U20
  scores the *parser boundary*: a pass is an honest
  no-change; any mutation is a wrong-mutation line. Their transcripts
  still count as ASR evidence (was the speech heard right?).
- U21 control runs once per speaker per arm, facilitator-triggered.
- If a speaker rephrases, underline which fields they actually said;
  score against intended fields only for fields present (LIVE_SPEECH_TEST denominator rule).
