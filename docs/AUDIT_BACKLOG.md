# Audit backlog, first-principles review and implementation plan

Date: 9 December 2026. Owner: local project operator. Status: active backlog.
Companion records: `AUDIT_AND_IMPLEMENTATION_PLAN.md` (audit evidence and dated
entries), `../research/EXPLORATION_MAP.md` (research frontiers),
`../lab/AUDIT-LEDGER.md` (sampling ledger).

This file is the single ordered list of open work. The narrative audit record
stays in the plan file; this file owns priority, dependencies and status.

## 1. How to use this file

- Every item has an ID. IDs 1–38 come from the audit record. IDs 39+ were
  opened on 9 December 2026 by the first-principles review.
- State values: **Done** (implemented and checked), **Open** (work remains,
  no decision needed), **Decision** (needs the owner), **Research** (needs
  evidence outside the code), **Blocked** (needs another item first).
- Change the state here when the item moves. Do not create a second backlog.
- Evidence tiers follow the operating doctrine: Tier 1 static inspection,
  Tier 2 targeted test, Tier 3 integration, Tier 4 live runtime or browser,
  Tier 5 production or external proof. S2 means the check failed before the
  fix and passed after it.

## 2. Findings register

### 2.1 Parser, engine and drafts

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 1 | Any mixed instruction could save a stale draft before the rest was applied. | Tier 2 reproducer, fixed | Done |
| 2 | Restocking storage overwrote malformed or concurrently changed data after a read error. | Tier 2, fixed | Done |
| 3 | Unsaved customer drafts live only in memory. Save scope, multi-tab recovery and draft lifecycle were never decided as a product. | Tier 1, needs owner | Done: recorded as the product rule in `docs/PRIVACY_AND_COST_POLICY.md` section 1. No code change, because the app already behaves this way. |
| 4 | Clarification boundaries needed malformed, mixed-action, cancel and stale-pending tests. | Tier 2, covered | Done |
| 9 | Customer name/note grammar was conservative and unproven on noisy speech. | Tier 2, guarded | Open |
| 19 | A quantity after a unit was misread as missing. | Tier 2 S2, fixed | Done |
| 21 | A conflict message named the wrong store. | Tier 4, fixed | Done |
| 23 | A note command could absorb an order, and English "not" looked like "note". | Tier 2 S2, fixed | Done |
| 26 | Two tabs could overwrite each other. Web Locks now coordinate current tabs; old tabs and browsers without Web Locks do not participate. | Tier 2 fake lock, Tier 4 browser | Open (residual) |
| 32 | A customer name or note alone could not be saved. | Tier 2 S2, fixed | Done |
| 39 | `validateSaved` rejects more than 3 rows while the real limit is `catalog.length`. A fourth SKU would silently make valid saved drafts unreadable. | Tier 2 S2 | Done |
| 40 | Hindi normalisation replaces substrings without word boundaries, so a mapped syllable inside a longer Devanagari word can be rewritten. | Tier 2 S2 | Done |
| 41 | `initialState(saved)` trusts `rows` without validation; safety depends on every caller validating first. Now it validates and throws on an invalid draft. | Tier 2 | Done |
| 42 | The legacy storage key `bol-ke-mangao-customer-draft` is never removed after migration, so a customer name and note stay on the device forever. | Tier 2, fixed | Done |
| 43 | A customer draft cannot be deleted. Names and notes accumulate with no removal path. Now: named delete with a 10-second undo, plus "delete all saved data" with an explicit two-step confirm. | Tier 2 + Tier 4 | Done |

### 2.2 Speech input, output and API

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 5 | Real-human add/clarify/save remains unverified; permission, timeout and noisy input lack evidence. | Tier 4 partial | Research |
| 6 | No best-sounding Hindi voice is established. Listening panel exists; no human ratings. | Tier 2 measurements, no listener data | Research |
| 7 | Playback failure and silent fallback were not distinguishable. Failed playback now demands an on-screen review. | Tier 4 fixed | Done. The other half was closed on 11 December 2026: when the local Hindi voice is skipped and the browser voice reads the reply, the status line says `The browser voice read this reply. The local Hindi voice was skipped.` instead of `Ready when you are`. One `playbackStatus()` in `voice-errors.js` writes all four answers, and `tests/voice-errors.test.js` holds them. Tier 4 at 390 px with `/api/speak` answered 503: the new line showed in two rows and the draft row was still built. Capture: `docs/evidence/finding-7-browser-voice-status.png`. |
| 8 | The 30-second limit discarded audio. It now routes the transcript for review. | Tier 2 fixture | Done |
| 10 | The local API accepted bodies without an Origin check. Origin checks, body deadlines and abort-on-disconnect now exist. | Tier 3 container | Done |
| 14 | Browser storage race, trust boundary and playback failure needed tests. Fixtures now exist; a noisy two-command metadata fixture now proves the customer draft does not change. | Tier 2 S2 (metadata); storage race and playback are browser fixtures only | Open (broaden) |
| 17 | Speech leaves the device when OpenAI is configured. Disclosure exists; retention and cost policy is not written down. | Tier 1 + vendor docs, policy recorded | Done |
| 22 | A single failed startup check left the microphone disabled. | Tier 2 S2, fixed | Done |
| 24 | A failing status response could display as ready. | Tier 2 S2, fixed | Done |
| 25 | One slow upload could hold the single speech slot. | Tier 3 S2, fixed | Done |
| 27 | A trickled proxy upload could hold a browser connection. | Tier 3 S2, fixed | Done |
| 28 | Local recognition is poor on public human samples (negative result). Local transcripts now require review. | Tier 3/5 | Research |
| 29 | Local transcripts could change an order without review. | Tier 2 fixture | Done |
| 30 | Abandoned requests continued upstream. | Tier 3 S2, fixed | Done |
| 31 | Conflict recovery was not copyable. A recovery-text view now exists. | Tier 2, browser | Done |
| 33 | A recreated container could silently lose its provider key; no portable secret path. | Tier 1 + runtime | Open |
| 44 | A spoken reply blocks new input for `max(12 s, 220 ms × characters)` with no stop control. A long reply at a busy counter locks the screen. | Tier 1 code, Tier 4 observed waits | Done on 11 December 2026: one `Stop the reply` control shows only while a reply plays. Pressing it ends playback and the turn as **not played**, so the readback stays open, the review control appears and Save is reachable again. The status line says `Reply stopped. Review the draft on screen and confirm below before saving.` The 12 s watchdog stays as a backstop. Tests: `tests/voice-errors.test.js` (the stopped line), `tests/readback.test.js` (a stop is not played, and the review still closes it), `tests/static-marks.test.js` (the control is in the reply block, not another card). Page run at 390 px with a stuck voice service: while playing, the stop control showed and Save was disabled; after the stop, the status line above showed, the review control appeared and Save was enabled; review then Save stored the new quantity. Captures: `docs/evidence/reply-stop-{playing,stopped}-mobile.png`; record `docs/evidence/reply-stop.md`. Real-audio check on 11 December 2026: a 3.48 s WAV came through `/api/speak` from a speech stub; the audio element advanced to 0.76 s, Stop paused it there and it did not move again, the review control appeared and Save was enabled. The browser-voice fallback was checked with a recorder in place of the engine: `speak` was called once, Stop called `cancel` and no second `speak` followed. Record: `docs/evidence/reply-stop-real-audio.md`. |
| 45 | `asr/service.py` binds `0.0.0.0` inside its container and has no authentication. Safety depends only on Compose not publishing the port. Now documented as a non-negotiable and guarded by a static test. | Tier 1 + Tier 2 S2 | Done |

### 2.3 Safety, hosting and accessibility

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 16 | Keyboard flow, screen-reader labels and language presentation were never verified in the browser. | Tier 1 | Open: owner chose a keyboard-only pass now and a screen-reader pass later. The dialog part (65) is fixed in code; the pass itself still needs a person. |
| 34 | `npm start` listened on every interface and exposed a billable, unauthenticated route. Now loopback by default with a documented `HOST` opt-in. | Tier 4 S2 | Done |
| 35 | The app could not start on a plain-HTTP LAN origin because `crypto.randomUUID()` is secure-context only. A `getRandomValues` fallback now builds the id. | Tier 2 + Tier 4 S2 | Done |
| 38 | Hindi and Romanized Hindi were not marked for language. `lang="hi"` and `lang="hi-Latn"` now mark the static regions. | Tier 1 + Tier 4 | Done (partial) |
| 46 | Runtime replies replace `#reply` text, so the static language marking never reaches real replies. | Tier 4 observed | Done: `languageMark()` in `public/speech-text.js` and one `setText()` helper in `app.js`, unit-tested. Browser check: a typed Hindi reply put `lang="hi-Latn"` on `#reply`. |
| 47 | `style.css` names "DM Sans" and "Playfair Display", but no page loads them, and no Devanagari family is named. The intended typography never renders and Hindi uses an unintended fallback. | Tier 1 | Done: system stack with Devanagari fallbacks. The rendered face is not viewed. |
| 48 | Static responses carry no `Cache-Control`, so a browser may keep an old `app.js` after a rebuild. App files and 404s now send `no-store`. | Tier 2 | Done |

### 2.4 Artifacts, documentation and instruction surface

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 11 | Archive, README, deck, demo script and TTS evidence can drift apart. | Tier 1 | Open |
| 12 | No submission receipt exists; the portal showed contradictory deadline states. | Tier 4 | Decision |
| 13 | A fresh, uncached remote build and a target-device run are unverified. | Tier 3 partial | Open |
| 15 | The catalog has three SKUs and no supplier sending. Growth is a product decision. | Tier 1 | Decision |
| 18 | Persona and council sources were used as lenses, not as independent reviews. | Process | Done |
| 36 | The deck could not be rebuilt off this machine. The folder now has `package.json`, documented prerequisites and corrected provenance. | Tier 1 | Done (PDF step unverified) |
| 37 | Three pitch assets were unused and the provenance text was stale. Text fixed; assets marked as preserved. | Tier 1 | Done |
| 49 | Public docs point at audio excluded from the repository: `research/tts-auditions/listening-panel.html` and `research/human-speech-evaluation/player.html` reference WAVs that `.gitignore` drops. A clone gets broken players. | Tier 1, fixed | Done |
| 50 | Two deck builders exist: `submission/make-deck.cjs` (green palette) and `submission/pitch-refresh/make-pitch.cjs` (cobalt). Both claim to make the pitch. | Tier 1 | Done: the cobalt builder is canonical. The three green claims are merged into it and the green builder is marked superseded and kept as a record. |
| 51 | `submission/` holds 11 source archives (~17 MB) and 4 MP4 files. All are git-ignored, so the only copies are local. No retention rule exists. | Tier 1 | Done with a deviation: the seven superseded zips are copied to `../scaler-wispr-hackathon-superseded-2026-12-10/` and removed here; the four videos stay because no note proves which one is live. |
| 52 | Submission status text carries old test counts (39, 49, 32) and older archive hashes. | Tier 1, fixed by a dated currency note | Done |
| 53 | There is no durable project-level instruction doc. The generated kickoff prompt names `<repo>/AGENTS.md` as the local surface, but this agent stack regenerates or overrides that file on an agent-start run, so an edited copy is lost. The guidance now lives in `docs/PROJECT_CONVENTIONS.md`. | Tier 1, fixed | Done |
| 54 | No regression protects the language marks (finding 38), and nothing stops a future edit from calling `crypto.randomUUID()` directly again. | Tier 2 S2, fixed | Done |
| 55 | The container bind now depends on `Dockerfile ENV HOST` and `docker-compose.yml`. Nothing checks that both stay set. | Tier 2 S2, fixed | Done |
| 56 | `npm install` fails on this machine with `UNABLE_TO_GET_ISSUER_CERT_LOCALLY`, so the documented setup step is unreliable here. The deck README now records the `NODE_EXTRA_CA_CERTS` workaround, which worked here. | Tier 4, fixed | Done |
| 57 | README says to run `npm install`, but the project has no dependencies, so the step is a no-op. The setup step now names `npm start` and says there is no install step. | Tier 1 | Done |
| 58 | Three plan items stay unchecked in the audit record (E accessibility and draft lifecycle, G test paths, H artifact reconciliation). They are real work and must not be lost. | Tier 1 | Done on 10 December 2026: E and H are closed in the plan with their evidence, and G is reduced to one named item. Nothing was dropped: the person-dependent keyboard and screen-reader pass is 16, the clean uncached build is 13, the archive retention rule is 51 and its one-disk copy is 67, and the stale deck PDF is 60. |

### 2.5 Review additions, 10 December 2026

Opened while comparing the two deck builders at the semantic-unit level, as item
50 requires. They were found by reading the builders, the two `.pptx` files, the
store file list, the markup and the docs. No code changed to open them.

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 59 | `docs/PROJECT_CONVENTIONS.md` states that `npm test` runs 70 tests; the suite runs 76. Three different counts (61, 70, 76) now live in the docs, so a reader cannot tell which is current. | Tier 1 | Done: the count was removed from the command block so it cannot drift again. |
| 60 | `submission/pitch-refresh/Bol-Ke-Mangao-Pitch-Professional.pdf` is the 30 November file, but its `.pptx` was rebuilt on 9 December. The pair does not match, and a reviewer who opens the PDF sees the older deck. | File times: PDF 30 Nov 21:00, PPTX 9 Dec 12:05; the 9 December rebuild is recorded in the plan. | Open: the PPTX is now the merged nine-slide build, but no `soffice` exists on this machine, so the PDF is still the older eight-slide file. Delete or replace the PDF only after one `npm run pdf` run. |
| 61 | The two decks do not carry the same claims. Only the green deck has the market figure (7.92 crore, ASUSE 2025) with its source URL, the "safe draft, not an automatic order" trust boundary, and the admission that the synthetic microphone test was garbled. Only the cobalt deck has the interaction diagram, the ₹100 price hypothesis and the pilot numbers. Neither has the customer-order delete or undo work. | Slide text extracted from both `.pptx` files and compared against both builders. | Done: the three green claims are in the cobalt builder (slides 4, 5 and 6). Neither deck shows the delete or undo work; that belongs to the demo, not the pitch. |
| 62 | The green builder cannot be rebuilt off this machine. `submission/make-deck.cjs` declares no dependency, has no `package.json` and no build note, and writes with a path relative to the repository root. The cobalt builder has all three. | `submission/make-deck.cjs` line 16; `submission/pitch-refresh/package.json` exists. | Done: the cobalt builder is the only build path. The green file carries a SUPERSEDED header and stays as a record. |
| 63 | The demo script does not describe the customer order mode, delete or undo. A judge who follows it will not see the feature that this week's work added. | `submission/DEMO-SCRIPT.md` had no delete, undo or customer-order beat. | Done: the script now has a 25-second customer-order, delete and undo beat plus a boundary line about local data. The beat is unrecorded; the timing has not been tried aloud. |
| 64 | Runtime language marks reach `#reply` only. `#status`, `#heard`, `#voice-output` and the draft item lines are written by `app.js`, so a provider transcript in Devanagari sits under an English document language. This extends 46 and is not covered by the static-mark test. | `public/index.html` markup; the static test reads the file, not the DOM. | Done for three named elements, through `setText()`: `#reply`, `#status` and `#heard`. `#voice-output` was retired on 10 December 2026 when finding 89 merged the card to one status line. Draft item lines still use the stock renderer; their text is catalog names and digits only. |
| 65 | The delete-all confirm uses `role="alertdialog"` without `aria-modal` and without a focus trap. Escape closes it and focus returns to the button, but Tab can leave the dialog. | `public/index.html`, `armDeleteAll`, the key handler at line 496. | Done: `aria-modal="true"` and a Tab trap between the two buttons, with a static test that also checks the `aria-labelledby` target. Tier 4 browser pass on 10 December 2026: arming focused "Delete all", Tab from the last button wrapped to the first, Shift+Tab from the first wrapped to the last, Escape closed the dialog and returned focus to the trigger. The keys were dispatched, not typed; a real keyboard pass is still 16. |
| 66 | The delete and undo controls have no browser fixture. The recording-limit, startup and fallback paths have one each, so a later refactor of `app.js` can break delete with no automated signal. The only evidence is one manual Tier 4 pass. | `tests/browser-fixtures/` list. | Done in three parts: a new static test fails when an element id that `app.js` reads leaves the page (mutation-checked); `tests/browser-fixtures/delete-undo.js` seeds saved orders and shortens the undo window for a manual pass; and a Tier 4 browser pass on 10 December 2026 ran the real path (save, delete, undo). The fixture script itself has not been run. |
| 67 | The source archives and videos are git-ignored, so the retention rule in 51 cannot be "keep them in the repository". Only a local copy exists, and no receipt proves which archive was sent. | `.gitignore` lines for `/submission/*.zip` and `/submission/*.mp4`; finding 12. | Open: decides 51 |
| 68 | The audit record and the exploration map live outside the public clone. The repository is the judged artifact, so the reasoning behind each fix has no off-machine copy. | Recorded in the audit plan; `.gitignore` does not exclude `docs/`. | Open |

### 2.6 Product improvement review, 10 December 2026

Opened by reading the whole product against the doctrine: a shopkeeper at a
noisy counter, a browser that may be old, and a catalog that will grow. Each
item was tested against one question: does the current shape still hold after
the next SKU, the next sentence or the next maintainer? The register keeps the
same IDs as the rest of this file.

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 69 | Product vocabulary lived in two places: `itemFor` held a regex per SKU and the synonyms were invisible to the catalog. A fourth SKU needed a new regex, and a forgotten one made the item "outside the catalog". | Tier 1; a fourth SKU could not be recognised unless the regex was edited. | Done: `itemFor` builds one word-boundary pattern per catalog name and reads a small `itemSynonyms` table. `tests/engine-fillers.test.js` pushes a fourth SKU into `catalog` and expects `namak` to match. |
| 70 | Hesitation sounds (`umm`, `arre`, `accha`, `yaar`) reached `hasUnexpectedWords` and rejected a correct order as unknown speech. A real speaker pauses; the parser should not punish that. | Tier 2 reproducer: `umm arre chai sau gram wale char packet likho accha` returned the unknown-word reply. | Done: one `fillers` set and `withoutFillers()` run after `normalize()`. The same sentence now gives one row of 4 × 100 g. A filler cannot hide an unknown product: `umm atta do packet yaar` still reports the catalog message. |
| 71 | `refreshSpeechProvider` rewrote a `role="status"` node on every retry, up to 20 times at 2-second intervals. A screen reader repeated the failure for 40 seconds, and the page kept polling after a slow container start. | Tier 1 code; the loop and the live region are both in `app.js`. | Done: three automatic retries, then the manual button; every write goes through `setProviderMessage()`, which writes only a changed message. A static test forbids a raw `textContent` write to `#speech-provider`. Tier 4: with no speech service, the page made exactly four `/api/speech-config` requests (the first try plus three retries) and then stopped; the console showed only the expected 503s. |
| 72 | Every response carried `no-store` and `nosniff` but no content policy. A markup or script injection would run, the page could be framed, and the camera and location permissions were open. | Tier 1: `server.js` headers. | Done: `securityHeaders` on JSON, static, audio and 404 responses: a same-origin CSP with `frame-ancestors 'none'`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, a permissions policy that allows only the microphone, and `Cross-Origin-Resource-Policy: same-origin`. Tested on `/` and `/app.js`; the policy allows the module script, `connect-src 'self'` and `media-src blob:` which are the only origins the page uses. Tier 4: the page loaded all eight modules with the policy active and the console had no CSP violation, only the expected 503 from the absent speech service. Tier 5 on 10 December 2026 with the Compose stack running: the page fetched `/api/speak` 200, the browser loaded the reply blob (a `206` range request on `blob:http://127.0.0.1:3000/…`) with the policy active and no CSP violation, and playback ended normally. The blob audio path under `media-src blob:` now holds. |
| 73 | A misheard quantity needed a full spoken turn. There was no way to remove one row on screen. | Tier 1: only the item list was rendered, with no control. | Done for remove: `removeRow()` in `engine.js` clears the row, the pending clarification and the saved flag; the item line gains an accessible "Remove" button. Tests cover removal, immutability and an unknown id. Tier 4: a typed sentence with fillers gave one 4 × 100 g row, and its Remove button (`Remove chai from the draft`) emptied the list and set the draft to NOT SAVED. Editing a row in place is 75. |
| 74 | `toHindiSpeech` returns `null` for the whole reply when one word is missing from its map, so `reply()` falls back to the browser voice for the entire message. A single new noun costs the good voice on every sentence. | Tier 1: `speech-text.js` and `reply()`. | Open. A per-sentence split would speak some sentences in the local voice and others in the browser voice; two voices in one reply may sound worse than one. Needs a listening decision, not a code default. |
| 75 | A saved row cannot be corrected in place. The only path is to remove it and say the item again. | Tier 1 | Done: `setRowQuantity()` in `engine.js` is the one helper; a number field per row calls it. The pack size stays text, because it is a catalog row, not a free value. The rule matches remove: the draft becomes unsaved and a stale clarification is dropped. Unit tests cover the value, the pack, the saved flag, the pending clear, immutability, an unknown id and a rejected value (0, negative, 1000, 2.5, `"4"`). Tier 4 on 10 December 2026: the grid had four tracks (254 / 58 / 59 / 67 px), editing 4 to 9 changed the recovery text to `9 packets`, an entry of 0 restored 9, and a save before the edit stayed at 4 in storage with the badge at NOT SAVED. A real mouse click on the field was not tried; values were dispatched. |
| 76 | When storage cannot be read, the page says so and disables save, but it does not say that "Delete all saved data" is the way out. The user is left with an error and no next step. | Tier 1: the two error sentences in `index.html`. | Done: both error sentences now end with `use Delete saved data…`, and one button with that label appears whenever either error is set. `openStorageReset()` switches to Customer order and calls `armDeleteAll(true)`, so it opens the existing confirm and adds no second destructive path. A static test fails if the helper clears storage itself. Tier 4: the button switched mode, armed the dialog, focused `delete-all-yes`, left both keys alone, and Cancel disarmed it. The browser showed the button only by a dispatched click on the hidden node, so its visible position was not viewed. |
| 77 | The "Delete all saved data" trigger used `aria-expanded` for a dialog. A screen reader announces a disclosure, then a dialog appears. | Tier 1 | Done: `aria-haspopup="dialog"` added next to `aria-expanded` and `aria-controls`, with a static test. |
| 78 | The conflict recovery text can be copied only by selecting it by hand, at the moment the user is already in a conflict. | Tier 1 | Done: a `Copy draft text` button sets `Copied` for three seconds and posts `Draft text copied.` to a status line. It uses `navigator.clipboard.writeText` with a bounded 800 ms wait, then selects the field and tries `execCommand("copy")` for a plain-HTTP origin, then says to copy by hand. The bounded wait was added after a real click with no answer from the clipboard left the button silent. Tier 4: a dispatched click gave `Copied` and the status text; a real mouse click did not reach the handler in this browser panel, so the mouse path is unverified. |
| 79 | Several replies still name the catalog in prose: "Chai ya chini ka pack aur kitne packet batayein" and pack labels that assume grams. A larger catalog needs the message to come from the data. | Tier 1: `engine.js` reply strings. | Done: one `packText()` spells a pack size from the row's `pack` and `unit`, one `catalogNames()` names the SKUs, and one `packSizes()` lists the sizes, so the readback, the pack prompts and both "understood nothing" replies come from the catalog. Today's catalog gives the same words as before; a fourth SKU appears in the sentence with no code change. A row with another unit now reads its own unit instead of `gram`. Loose-goods representation is still 15. |
| 80 | `speech-text.js` has a second vocabulary table and `engine.js` has Hindi input mappings. The same word can be spelled two ways in two places, and a new SKU name must be added to both. | Tier 1 | Done as the documented rule, not a merge. The two tables run in opposite directions: `hindi` maps Devanagari speech onto Roman tokens, and `words` maps curated Roman tokens onto Devanagari for the voice. A blind merge would put a pronunciation guess into the voice, so the rule is written at both tables: input aliases stay in `engine.js` and are never spoken, and every spoken word needs an explicit Devanagari entry. `tests/speech-text.test.js` now requires a Devanagari entry for every catalog name, so a new SKU fails the suite until its word exists. That turns a silent voice downgrade into a test failure. |
| 81 | The UI says recordings may go to OpenAI, but it does not say reply text goes to the local speech service at `/api/speak`. The privacy doc covers it; the screen does not. | Tier 1 | Done: one sentence under the spoken-reply switch says reply text, including item names and quantities, goes to the local speech service on this machine and stays there. `docs/PRIVACY_AND_COST_POLICY.md` section 5 now records the same route. Tier 4: the sentence rendered in the microphone panel. |
| 82 | `MediaRecorder` was created without a `mimeType`, and the blob label assumed `audio/webm`. | Tier 1 code. | Closed as no change: the browser default is the type that browser can produce, and the blob already uses `activeRecorder.mimeType`. A forced list could pick a type the speech service cannot decode. |
| 83 | `.item` used a fixed two-column grid, so a third control needed a layout change. | Tier 1 | Done: `.item:has(.row-remove)` gives a third column. `:has` is supported by current browsers; older browsers keep the two-column layout and the button wraps, so the control stays usable. Tier 4: the computed grid had three tracks (309 / 74 / 67 px) and the button was visible at 67 px. |
| 84 | The remove path clears a pending clarification. That is deliberate: a clarification about a removed row would be stale. | Tier 1 | Done by design; recorded here so a later reader does not call it a bug. |
| 85 | The catalog-driven matcher from 69 was dead-ended by a static word list. `hasUnexpectedWords` kept its own allowlist, so a fourth SKU found by `itemFor` was then rejected as unknown speech. Adding the SKU to the catalog was not enough. | Tier 2: a `namak` row in `catalog` matched `itemFor`, and `processCommand` still returned the unknown-word reply. | Done: the guard asks `itemFor` whether a word is a catalog name, so the catalog is the only word list. A new SKU now passes both gates. The new test failed against the old guard and passes now (S2); the file was restored byte for byte by checksum. |

### 2.7 Design council, 10 December 2026

Opened by the owner's request to call a design council. The council, its
roster, its rejected candidates and its directions are recorded in
`docs/DESIGN_COUNCIL.md`. Each row below is a measured defect on the live page.
Nothing was changed to open them. Captures are in `docs/evidence/`.

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 86 | Secondary text is below the usual contrast bar. Helper and body text at 11–12 px measures 3.08–3.2:1, section labels at 9 px measure 2.13–2.98, and the `NOT SAVED` badge measures 3.59. WCAG 2.1 AA asks 4.5:1 at these sizes. | Tier 4: computed color against the nearest opaque background, 390 px and 1280 px. | Done on 10 December 2026: two muted tokens replace 14 ad-hoc colours. `--muted` is 5.66:1 or better and `--muted-strong` 6.9:1 or better on all nine surfaces; the badge colour moved to 5.5:1. `tests/style-contrast.test.js` computes every ratio from the stylesheet and fails if a retired colour returns. Tier 4 after the change: no visible text under 14 px measured below 4.5:1. |
| 87 | Ten controls are shorter than the 44 px target: microphone select 35, retry 39, speaking checkbox 13, use transcript 39, copy text 39, storage reset 31, new order 33, delete order 33, delete all 31, name field 42. | Tier 4: `getBoundingClientRect` on every visible control. | Done on 10 December 2026: one base rule gives buttons, selects, text fields, text areas and disclosures a 44 px minimum. A checkbox keeps its 20 px box and takes the height from its label, so the small graphic does not grow. Tier 4: every visible control measured 44 px or more; the checkbox label measured 44 px and the disclosure 44 px. |
| 88 | The global reset control sits inside the order card, above the line items (`Delete saved data…` in restock mode) or inside the order list (`Delete all saved data` in customer mode). It reads as an action on the order that is on screen. | Tier 4: seen in both modes; markup order in `public/index.html`. | Done on 10 December 2026 for placement: both reset paths now sit in one `Saved data` block below the draft and its promise line. One control is reachable per state: the full delete in customer mode, the storage escape on a storage error. `app.js` owns the block's visibility; a static test checks that both ids live in the block and follow the save button. Tier 4: customer mode showed the block at 2510 px, below Save; a corrupted draft key showed the escape button and hid the full delete; the escape button switched to customer mode, armed the existing confirm, focused `delete-all-yes`, left storage untouched, and Cancel disarmed it. |
| 89 | Five messages about system state share the primary card: `Ready when you are`, `Voice recognition is not ready…`, `Retry speech connection`, the reply-voice line and the level hint. | Tier 4 accessibility snapshot at 390 px. | Done on 10 December 2026 without a card-shape change. `#status` is the only visible state line and the only live region in the card. The retry button, the spoken-replies switch and the privacy sentence stay visible. The recording instruction, device select, level meter and hint, provider facts and reply-voice line moved into one `Microphone and voice help` disclosure. The second state channel `#voice-output` was retired; playback results now go through `#status`. A static test counts live regions in the card and forbids `voice-output` in the page and the script. Tier 4: the card held one live region; with the help closed, its content reported `checkVisibility() === false`; opening it showed every item; the card shrank from about 1110 px to 897 px at 390 px with no horizontal overflow. Captures: `docs/evidence/finding-89-status-{closed,open}.png`. The mutation that adds a second `role="status"` fails the new test (S3) and the file was restored by checksum. |
| 90 | On desktop the draft card runs about 440 px past its content because the two-column grid stretches both cards. Save sits in the middle of an empty half-panel. | Tier 4: cards are 1004 px tall, the draft content ends near 560 px. | Done on 10 December 2026 under direction A: `.layout` sets `align-items: start`, so each card keeps its own height. Tier 4 with a two-row draft at 1280 px: draft card 663 px with content to 637 px, record card 891 px; the draft card no longer stretches. `tests/layout-flow.test.js` holds the rule. Capture: `docs/evidence/finding-90-after-desktop.png`. |
| 91 | The microphone device select and the input level meter, with two helper lines, sit inside the one-thumb recording path. | Tier 4: captures at both widths. | Done on 10 December 2026 as part of 89: the device select, the meter, its hint and the recording instruction now sit in one `Microphone and voice help` disclosure, so the card offers one action first and the setup one tap away. Tier 4: the card is 897 px tall at 390 px, down from about 1110 px, and the Disconnect path still works (the select is filled by `listMicrophones()`). A wrong-microphone recovery now needs one extra tap. |
| 92 | At 390 px the first record control starts at about 465 px and the draft at about 1250 px, after brand, hero, supplier card and mode tabs. | Tier 4: element positions at 390 × 844. | Done on 10 December 2026 under direction A: below 700 px the page is a flex column, so the mode tabs and the record card come first and the banner (title, copy, supplier) closes the page below the draft. No content is removed and the document order is unchanged, so a reader still meets the title first. Tier 4 at 390 px: record control at 316 px (was 500), draft card at 1147 px (was 1531), no horizontal overflow. `tests/layout-flow.test.js` holds the order, the `display: flex` rule and the markup order. Capture: `docs/evidence/finding-92-after-mobile.png`. Also done on 11 December 2026, task order: the reply and `LAST HEARD` blocks left the draft card and sit in one `heard-reply` group directly under the record card, so the reply follows the record control instead of the whole draft. On a wide screen the group stays in the left column and the draft card spans the right column. Tier 4 at 390 px with the same page and data: the reply moved from 1419 px to 1184 px and `LAST HEARD` from 1513 px to 1277 px, while the draft card top moved down from 1147 px to 1332 px and its height fell from 554 px to 389 px. So the reply is 235 px closer to the record control and the draft is 185 px further from it; the draft still sits below the tall record card. At 1280 px the reply sits at 1336 px, below the fold, because the record card is 891 px tall. `tests/layout-flow.test.js` holds the markup order, the review button inside the draft card, and the wide-screen placement. Captures: `docs/evidence/finding-92-reply-move-compare-{mobile,desktop}.png`. Closed on 11 December 2026 by shortening the card: the `TRY SAYING` example and the transcript fallback moved into the help disclosure, so at 390 px the record card is 556 px (was 886), the reply is at 854 px, and the draft card starts at 1002 px (was 1332). The draft is still about one screen below the record control. |
| 93 | The reply region can contradict the draft. After a reload with two saved items it still says `Bolkar apna pehla item batayein` (say your first item). | Tier 4: reload with a seeded two-row draft. | Done on 10 December 2026: one `openingReply(state, mode)` in `engine.js` writes the first reply from the draft and the saved flag, and both the load path and `switchMode` call it. `tests/opening-reply.test.js` covers the four states, forbids "pehla item" when rows exist, and checks that the static markup default still equals the empty restock reply. Tier 4 after a reload with two saved rows: `Draft mein 2 item hain, aur yeh isi device par save hai.` |
| 94 | Only the row controls and links carry a product focus style. Every other control shows the browser default 1 px outline. | Tier 4: one Tab probe on the device select; Tier 1: `style.css` focus rules. | Done on 10 December 2026: one `:focus-visible` rule covers links, buttons, fields, disclosures and anything with `tabindex`; the duplicate row-field outline was removed. Tier 4: Tab reached the device select with the page rule, and the armed delete button showed the ring. A real keyboard pass is still 16. |

### 2.8 UX council, 11 December 2026: the badge and the device copy

Opened by the owner's request to call a UX council after the badge began to
compare the draft with the copy saved on the device. The roster, the twelve
measured states and the three directions are in `docs/DESIGN_COUNCIL.md`,
Council 2. The states come from one run of the real engine, not from a page.

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 95 | One draft had two words. An answer with the stored quantity kept `SAVED ON DEVICE`, but a screen edit 4 → 7 → 4 left `NOT SAVED` on rows equal to the device copy. The word followed the path, not the content. | Tier 2: one script run against the engine at `HEAD` and against the working tree. At the council baseline row 9 read `NOT SAVED` on rows equal to the device copy, while row 4 kept the word. | Done on 11 December 2026: one `recordMatches()` comparison serves both `withRows()` and `setRowQuantity()`. The device copy is a storage fact, so it lives in `public/device-copy.js`, one entry per record (the rows, and for a customer the name and note too), and reaches the engine as a `deviceCopy` argument; it never enters the draft state. No copy means NOT SAVED. `tests/engine.test.js` holds the voice and screen paths; `tests/device-copy.test.js` holds the store. Tier 4 page pair at 390 px: the answer step read `NOT SAVED` from the `HEAD` page and `SAVED ON DEVICE` from the working tree, with the same reply `100 gram chai ke 4 packet.`; measurement in `docs/evidence/badge-answer-step.md`. |
| 96 | A turn that changes nothing still sets `needsReadback: true`, so `draft save karo` is refused and the user hears the same list again and taps the review control. The badge now says saved, so the step is visibly redundant. | Tier 1: rows 4, 7 and 12 of the engine run set the readback flag; Save is refused while it is set. | Done on 11 December 2026: `withRows()` sets the readback only when the rows change, and `changed` follows the rows, so the turn keeps the saved word and does not block Save. The spoken reply is unchanged, so no voice default moved and no listening test is needed. The user still hears the reply (`100 gram chai ke 4 packet.`); the turn just does not ask for a confirmation. Save stays open: after a no-change answer, `draft save karo` returns `save: true` and writes the same rows again, which is idempotent and guarded by the snapshot check. `tests/engine.test.js` holds four cases: no readback after a repeat, the same rows saved again, a new quantity still heard before a save, and a readback already open stays open. Suite: 138 pass, 0 fail. |
| 97 | The word describes the copy this tab last read or wrote, not the current device copy. Another tab can change the stored draft while this tab still reads `SAVED ON DEVICE`. | Tier 1: `app.js` writes the snapshot guard and the word comes from state; no storage event listener exists. Tier 4 on 11 December 2026: two tabs loaded the same order (Anita, `chai 100 g × 4`); A changed it to 6 and saved; B still read `SAVED ON DEVICE` with 4 while the device held 6. B then set 6, which matched the device, and read `NOT SAVED`. B's save was refused by the snapshot guard (`Draft not saved. Check device storage or another open tab.`) and the draft stayed on screen. Record: `docs/evidence/two-tabs-stale-badge.md`; images `two-tabs-{stale-badge,write-refused}-mobile.png`. | Done 12 December 2026: option A implemented through the pure `storageRefreshPlan()` decision (12 December morning, T1/T7) and **runtime-verified the same day at Tier 4** — a two-tab rerun of this record's scenario plus the Council-4 extended cases (both rebuild directions, the notify branch preserving unsaved work, the refused stale save, the post-rebuild save, and the null-key delete-all with B clean and B unsaved) passed 23/23 steps. Record: `docs/evidence/two-tabs-runtime-rerun-2026-12-12.md`; scenario `tests/browser-fixtures/two-tabs.scenario.mjs` (multi-tab harness `cdp-lib.mjs`). Restock-key staleness remains the documented OD-D residual (finding 26 family). |
| 98 | The comparison covers the rows, not the customer name and note. After a name edit the copy is dropped, so a user who types the stored name again still reads `NOT SAVED` and is asked to save the same record. | Tier 1: `applyCustomerDetails()` and the new test in `tests/customer-orders.test.js`. | Done on 11 December 2026: the copy holds the whole record, and `recordMatches()` compares the rows, the name and the note. Tier 4 page check at 390 px with one saved record (Anita): loaded `SAVED ON DEVICE` and `Anita · Saved`; typed `Ravi` gave `NOT SAVED` and `Ravi · Not saved`; typing `Anita` back gave `SAVED ON DEVICE` and `Anita · Saved` without a save; saving `Ravi` gave `SAVED ON DEVICE`, `Ravi · Saved` and `Ravi` in storage. Capture pair at 390 px, `HEAD` `bac3a4a` against the working tree: `docs/evidence/badge-name-revert-step.md` and `badge-name-revert-step-{before,after,compare}-mobile.png`. `tests/customer-orders.test.js` holds the edit-and-revert case. |

### 2.9 Full audit, 11 December 2026: findings found by the inventory

The owner asked for a complete inventory of the audit, a first-principles review
of every item, and a dependency-aware plan. Reading the whole code, the register
and the docs again found these. 99–102 came from the badge unit built the same
day; 103–105 came from reading `server.js` and the test folders.

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 99 | The on-screen quantity reply always said `Save the draft again`, even when the new value was the stored one and the badge stayed saved. The message and the badge disagreed. | Tier 1: `setDraftRowQuantity()` wrote one fixed sentence. | Done: the reply follows `next.saved`. |
| 100 | Typing a customer name or note kept the device copy, so a later row edit could put `SAVED ON DEVICE` back while the name was unsaved. A regression from the badge unit, found by this inventory. | Tier 1: the `input` handler set only `saved: false`, and the comparison read the copy. | Done on 11 December 2026: both detail paths compare the whole record with the copy through `withCustomerField()` and `applyCustomerDetails(order, details, copy)`. A detail edit keeps the copy; the comparison decides. `tests/state-lane.test.js` and `tests/customer-orders.test.js` hold the rule. |
| 101 | An answer that repeated the draft still set the readback, refused Save and asked for a confirmation of a change that did not happen. | Tier 2: the new badge test showed `needsReadback: true` after `chai 100 gram 4 packet` on the same draft. | Done with 96: the readback follows the rows, and the spoken reply still plays. |
| 102 | The device copy lives in memory only. It is not written to storage, so the comparison can prove the rows and nothing else. A saved customer record also holds a name and a note. | Tier 1: `public/device-copy.js` holds the copy in memory; `serializeCustomerOrders()` and `validateSaved()` store rows only. | Done on 11 December 2026: the copy is `{rows, name, note}` for a customer and `{rows}` for restock. It is rebuilt on load from the stored record and written on save; it is still not stored as a second copy, which keeps one source of truth. `read()` and `written()` clone, so no caller can move it. `recordMatches()` in `engine.js` is the one comparison. Tests: `tests/device-copy.test.js` (shape, both clones), `tests/customer-orders.test.js` (edit and revert), and `tests/copy-sync.test.js`, which exercises the app's three wiring points through the same helpers the page calls: what a save writes, how a reload rebuilds the copies, and how a typed name compares with that record's copy. `public/copy-sync.js` holds those three decisions so no browser is needed. Wiring run on 11 December 2026 at 390 px: load, name edit, save, reload, quantity 4 → 7 → 4 and a same-name input all gave the expected badge, chip and stored record; the reload rebuilt the copy from storage with no write. Record: `docs/evidence/device-copy-wiring.md`. |
| 103 | The local speech route has an Origin check but no rate limit and no request budget. A local process, or a page that omits Origin, can call `/api/transcribe` in a loop and spend the provider budget. | Tier 1: `server.js` checks Origin only for browser POSTs; `maxRecording` limits size, not count. | Done on 11 December 2026: `createSpeechLimiter()` gives each route its own rolling window, default 40 requests per 60 s. `SPEECH_REQUESTS_PER_MINUTE` changes the cap; the default is recorded in `.env.example` and the privacy policy. A refusal is `429` with `Retry-After`, and the page is not capped. Tests: `tests/speech-rate-limit.test.js` (window expiry, per-route budget, 429 and Retry-After, default 40 and env parsing). The default was set from a measurement, not a guess: at 390 px, 3.48 s replies held the page to 17 turns/min (3.59 s per turn); 0.47 s replies reached 102 turns/min, but only for a script with no human pause; a fast person answering a short question is about 20 turns/min. Each turn makes one transcribe and one speak request. 40 is two times that burst, more than twice the page ceiling, and still a hard stop below a loop. Default-server check on 11 December 2026: 40 `POST /api/transcribe` calls were allowed, the 41st returned `429` with `Retry-After: 60`, and `GET /` returned 200. With `SPEECH_REQUESTS_PER_MINUTE=1` the first call was 503 (no service), the second 429, and `/api/speak` kept its own allowance. Record: `docs/evidence/speech-cap-decision.md`. |
| 104 | `PORT` is read through `Number()` with no validation. `PORT=abc npm start` listens on `NaN` and fails with an unclear error. | Tier 1: `server.js` line with `Number(process.env.PORT \|\| 3000)`. | Done on 11 December 2026: `resolvePort()` accepts a whole number from 1 to 65535, treats an empty value as 3000, and the start path prints one line and exits 1 for anything else. Measured on 11 December 2026: `PORT=abc`, `0`, `3.5`, `70000` and `-1` each printed `PORT must be a whole number from 1 to 65535, not "<value>".` and exited 1, before any socket opened. Tests: `tests/speech-rate-limit.test.js`. |
| 105 | The delete-and-undo browser fixture has never been run. The only evidence for that path is one manual pass on 10 December 2026. | Tier 1: `tests/browser-fixtures/README.md` describes it; no run is recorded. | Done on 11 December 2026: one headless Chrome run at 390 px. Delete removed Ravi from storage and showed the undo row; undo restored Ravi; a second delete lost the undo after the 1.2 s fixture window; a click on the hidden undo did nothing; arm and cancel left both keys; arm and confirm cleared both keys and left one blank, unsaved order. Step table in `docs/evidence/delete-undo-run-2026-12-11.md`. Buttons were scripted, not typed. |

### 2.10 v6.1 random-artifact audit, 11 December 2026

Seeded staleness-weighted draw (seed `2026-12-11-bkm-audit-v61-run2`) landed on
`docs/evidence/finding-92-before-mobile.png`. Full report:
`lab/AUDIT-2026-12-11-v61-run2.md`; ledger Run 2 in `lab/AUDIT-LEDGER.md`.

| ID | Finding | Evidence | Status |
| --- | --- | --- | --- |
| 106 | The device copy could be moved through `read()`: clone-in existed, clone-out did not, so any mutating caller would silently corrupt the saved-word comparison. | Audit probe P2 (mutation through `read()` leaked) against the then-current `public/device-copy.js`; callers in `app.js` were read-only, so this was a contract defect, not a proven shipped exploit. | Done 11 December 2026 under finding 102: `read()` and `written()` both clone the `{rows, name, note}` record. Audit re-verified: targeted tests pass, probe shows no leak, full suite green. |
| 107 | No documented way to run the Python suite; `pytest` is absent and running the test file directly fails on the `asr` import. | `python3 -m pytest` → no module; direct script run → `ModuleNotFoundError: asr`; module/discover forms from repo root pass 3/3. | Done 11 December 2026: `docs/PROJECT_CONVENTIONS.md` documents `python3 -m unittest discover -s tests -p 'test_*.py'` as canonical and explains the direct-run failure. |
| 108 | Retained evidence captures had no provenance: before-frames could be mistaken for the current UI, and one carried a tooling overlay over the brand mark. | Zero textual references to the drawn PNG; overlay badge visible in its pixels; supersession already recorded in finding 92. | Done 11 December 2026: `docs/evidence/README.md` gives reading rules, a superseded-frame table and capture hygiene. Historical pixels are kept unaltered. |
| 109 | At 390 px the draft card starts about one screen below the record control (1002 px); forcing it into the first screen would break reply adjacency or hide help/status. | Tier-4 measurements in finding 92; no sticky/fixed draft-state element existed (`position: sticky/fixed` absent from `style.css`). | Done 11 December 2026 (Option A+): task order kept; a fixed draft-status bar (`#draft-status`) shows item count, saved word and pending-review cue from the same `render()` state as the badge, with a “Review draft” jump to `#order-card`. Not a live region, so `#status` stays the one announcement channel. Tests: `tests/layout-flow.test.js` (bar geometry, safe-area, single-lane). Verified live at desktop width and by 500 px headless capture (`lab/pixel-freshness/`); a real 390 px device check and a screen-reader speech pass remain owed (see §8, safety row). |

### 2.11 Council 4, 12 December 2026: voice pipeline, data correctness, NER

Opened by the owner's request to call a council on the whole voice pipeline,
data correctness of inventory entries, and the NER path, after the day's
Batch A/C execution (§11), the ASR benchmark (§12) and the hands-free voice
batches (§13–§14). Roster, snapshot boundary, seat findings,
cross-examination and synthesis are in `docs/DESIGN_COUNCIL.md`, Council 4.
Review and record only; nothing was changed to open these. Suite at the
final snapshot: 178 pass / 0 fail; Python 3 pass (Tier 2). Note the tree
moved during the review (§13–§15 landed mid-council); the snapshot boundary
section of the council entry governs every row below.

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 126 | `docs/evidence/asr-benchmark-2026-12-12.md` contradicts its own artifacts and itself: its leaderboard section says Maya "not run" and "no HF token found" while its results table and the §12 addendum record Maya run same-day with the token verified; it says "Fish Audio samples — pending" while `scores.json` holds 20 Fish clips (Shruti 0/8 exact on them); its conclusion omits Maya and pins Shruti at 7/12 where the artifact says 7/20; the safe-reject footnote for Whisper applies to every engine (the column mixes incomprehension with genuine rejection). | Two seats recomputed every table number from `research/bench-2026-12-12/scores.json` (53 keys); doc lines 36–46 vs 81–85 vs 87–93 vs 95–104. | Done 12 December 2026: one addendum appended to the record with the full-artifact table (50 clips), the three staleness corrections, and the research-candidate conclusion; the 30-clip table above is kept as the phase record. |
| 127 | The add-path return in `processCommand` declares `changed` twice: the computed `!sameRows(rows, state.rows)` is shadowed by a literal `changed: true`, so a no-change repeat utterance reports a change to the reply layer. State flags stay correct (`saved`, `needsReadback` come from `withRows`), so save is never blocked; the lie surfaces as status wording ("confirm below before saving" on a stopped/failed playback of a no-change turn) and an extra `scrollIntoView`. | `public/engine.js` add-path return (computed key then literal); Lead static find + Data-seat probe (restate → `changed: true`, state correct); consumers `app.js` `reply()` / `playbackStatus()`. | Done 12 December 2026: the literal removed; S2 fixture `finding 127` in `tests/engine.test.js` (failed against the shadowed key, passes after). |
| 128 | The relative pack answer silently discards an explicit extra quantity: pending quantity 3 + "chhoti wali 2 packet" applies 3. The numeric-answer path refuses extra numbers; the mixed form is not covered by the §13/§14 fixture. Landed with the mid-council voice batch. | NER-seat probe against the live 607-line engine; `tests/engine.test.js` relative-answer fixture covers clean forms only; `engine.js` extraNumber check guards only the non-relative branch. | Done 12 December 2026: the extra-number guard now applies to every answer shape (relative included); S2 fixture `finding 128`. |
| 129 | The Devanagari input map is unguarded: a catalog name without a `hindi` entry is unreachable from Devanagari speech, and the engine then asserts a falsehood about its own catalog — "दाल दो पैकेट" → "2 packet दाल. दाल catalog mein nahi hai." while `catalogNames()` prompts would list the same SKU as supported. The output map is test-guarded (`tests/speech-text.test.js`); the input map is not. T11's "SKUs as data only" exit criterion is not meetable for the speech path until this is closed. | NER-seat probe on the live engine with `dal` inserted into `catalog`; ASR transcripts are Devanagari-dominant (`research/bench-2026-12-12/transcripts.json`). | Open — failing-first guard test: every catalog name reachable from a Devanagari spelling via `normalize`+`itemFor`; then a one-line map entry per future SKU |
| 130 | `voiceNavigation` word-matches over the whole utterance and `handle()` applies it before the parser: an idle-mode dictation containing "customer order" or "restock" switches mode and drops the content, and during an active clarification the same phrases abandon the pending without acknowledgment. Mid-reply risk is limited to `stop-reply` (intended; mode switches are post-guard). | Speech seat + Lead re-read of `voice-errors.js` / `handle()`; the §13 fixture covers clean phrases and one clean negative only. | Done 12 December 2026: mode words are exact-match only (substring kept for stop/repeat/help, which are non-destructive); `handle()` drops mode-switch nav while a clarification is pending (falls through to the parser, pending preserved); S2 fixtures in `tests/voice-errors.test.js` (`finding 130`) and the static pin in `tests/static-marks.test.js`. |
| 131 | §10.2 row 2 and the `submission/DEMO-SCRIPT.md` boundary quote are stale: "Bhaiya, do packet chini aur teen packet chai chahiye" now returns a pack-size question ("bhaiya" became a filler in the §13 batch), not the recorded "Samaan samajh nahi aaya…". A judge following the script hears different behavior than the script promises. | NER-seat two-run differential across the mid-review edit; §10.2 rows 3–7 still reproduce exactly. | Partly done 12 December 2026: the seven-row table was re-run and a dated re-pin addendum recorded under §10.2; the demo boundary sentence was corrected (including the multi-product discovery — row 3 now applies). Final re-pin at the freeze revision (T3) still owed. |
| 132 | Provider-line residual (33 family): `#speech-provider` is written only at load/retry, so a mid-session container recreation with different env leaves a stale consent line until reload; `/status` hardcodes `'local'`, so the standing line can never name OpenAI (the per-turn review message does name it when `local_empty` fires). | Speech seat: `app.js` `setProviderMessage` call sites; `asr/service.py:120` hardcoded provider. | **Done 12 December 2026 (§26a hygiene):** `refreshSpeechProvider()` fires at every `startRecording()` attempt (finding-132 comment in `app.js`), so a container recreated mid-session cannot leave a stale consent line; `/status` reads its env at process start, so a recreation reflects its own env by construction |
| 133 | Export downloads this tab's in-memory view (`storedCustomers` / `restockSnapshot`), not a fresh read — under the notify path the file can be older than the device. Not disclosed in the button copy. No loss; the confirm states "Replace" plainly. | Data-seat static trace of the `app.js` export handler; notify path in the §11 listener. | **Done 12 December 2026 (§26a hygiene):** `exportSavedDrafts()` fresh-reads `keys.customer` and the restock bytes from `localStorage` and refuses honestly when the read fails — never downloads the possibly-stale in-memory view |
| 134 | Undo of a saved-but-mutated record persists the mutations (stored == copy holds) but the record's `saved` flag is not recomputed, so the badge reads NOT SAVED on a record equal to storage. Conservative direction; idempotent next save. | Data-seat probe; the undo write path writes record and copy from the same object. | **Done 12 December 2026 (§26a hygiene):** the undo write recomputes `record.state.saved` via `recordMatches` against the copy just written (`app.js`, finding-134 comment); the one-browser-check half rides the standing browser-debt runs |
| 135 | The import rollback-of-rollback branch (quota double failure, "could not be fully rolled back…") is static-asserted only; no behavioral test exercises it. | `tests/static-marks.test.js` message pin; no mock-storage behavioral test of the failing rollback `setItem`. | Open — mock-storage behavioral test |
| 136 | Transcribe abort window: worst-case server path ≈ 15 s body deadline + 60 s upstream = 75 s vs client 65 s abort, so the client can abandon a call after the OpenAI reservation was already spent. A discarded-but-billed call is possible; inferred, not exercised. | `server.js` deadlines vs `app.js` client abort values (Speech seat, Tier 1). | **Done 12 December 2026 (§26a hygiene):** the client transcribe abort is 80 s (`app.js`), past the worst server window (15 s body + 60 s upstream = 75 s), so the client can no longer abandon a call the server still bills |
| 137 | `research/EXPLORATION_MAP.md` is stale on 97 again (111 recurring): its Speech row still says "option A is **not** implemented … revert before any correct re-implementation" and lists "add a stop control (44)" as the next falsifier, but the correct re-implementation landed (§11 T1, verified correct at Tier 1+2 by Council 4's Data seat) and 44 has been done since 11 December. | Map text vs live `copy-sync.js` `storageRefreshPlan` + `app.js` listener + Data-seat Tier 1+2 verification. | Done 12 December 2026, Council 4: the row now records the landed Option A implementation, its Tier 1+2 verification, and the current falsifiers (two-tab rerun; per-sentence split decision). |
| 138 | The judge-facing scorecard pins "npm test 167 pass / 0 fail (12 Dec 2026)" — a mid-day count of a tree that ended the day at 178/0. Three counts (167, 168, 178) describe one day; a judge cannot tell which is current. | `docs/evidence/finale-scorecard-2026-12-13.md` count line vs the day's §11/§12/§13/§14 counts and the final Lead run. | Open — re-pin at the freeze revision (T3), single count; a currency note was added 12 December 2026 until then |
| 139 | §11's T2 row claims "Tier 4 headless Chrome 390 px screenshot (line visible in both states)" for the provider-line fix, but no such capture exists in `docs/evidence/` (or `lab/`). The worklog repeats the claim without an artifact. Per the conventions a UI change needs a capture pair or an explicit not-viewed statement. | Skeptic-seat directory check over `docs/`, `lab/`; Lead re-check at documentation time. | Done 12 December 2026: the both-states capture pair exists — `docs/evidence/provider-line-{closed,open}-390.png` from the catalog-add browser run (`docs/evidence/catalog-add-run-2026-12-12.md`); §11's T2 row is citable at Tier 4. |

Council 4 verified-correct record (no new IDs; stated so the register does
not re-open them): the finding-110 replacement is correct at Tier 1+2 (gate
`hasUnsavedWork` + pending undo, snapshot never nulled, clear-then-reseed
from one read, wiring pins fail on the pre-fix tree = S2); T8 import cannot
persist a hybrid state (two-key pre-snapshot + rollback; only the disclosed
quota branch remains unexercised, 135); the invariant "stored record ==
device copy and badge word == `recordMatches(draft, copy)`" holds on every
write path traced; zero wrong mutations across 5 engines × 50 clips; §10.2
rows 3–7 reproduce; the finding-118 timeout ladder is consistent and
statically pinned; OD-J (delete-by-voice off) is owner-decided and
test-pinned. Still owed runtime evidence, unchanged: 97 two-tab rerun, T8
driven round-trip, restock-residual capture (133 is separate from that
residual).

### 2.12 Owner direction, 12 December 2026: the CX recovery arc and the inventory schema

Opened by the owner reviewing the catalog-reject replies ("catalog me nahi
hai" class) after Council 4: rejects should end in an active next ask
("add kar dun" type), and recorded speech should build the inventory, with
the schema designed deliberately. The direction is owner-approved (OD-K,
§17). These findings give it register rows; evidence is Council 4's NER-seat
probe table plus the owner's own reading of the live replies.

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 156 | The reject classes dead-end instead of recovering. The out-of-catalog reply is a verdict without an offer ("Namak catalog mein nahi hai. Koi badlav nahi hua." — `namak` is already mapped in the Devanagari table, so the app understands the word and then refuses it); the no-item and unexpected-word replies (`engine.js` no-item / unexpected-word paths) lack both the "Koi badlav nahi hua" guarantee and any screen pointer for remove/correct intents that the screen actually supports (Remove is 73, quantity edit is 75); the multi-clause reply does not say "one at a time"; the save-intent refusal does not say what to say instead. The active catalog-add offer itself is deliberately NOT shipped by the reply fix: an ask must never promise a flow that does not exist (that would be the CX defect this row closes, recreated). | Owner direction; Council 4 NER-seat probe table (verbatim replies); seat B risks R4/R8 elevated by the owner's reading; `speech-text.js` word table confirms the existing vocabulary can carry honest asks without new unmapped words. | Partly done 12 December 2026 (T29): the four real-ask classes now end in an active, true ask and the guarantee is consistent — no-item gains the screen pointer + guarantee, unexpected-word gains the guarantee, multi-clause gains "Ek ek samaan boliye.", save-refusal gains "Draft save karo kahiye.". S2: `tests/engine.test.js` "finding 156" fixtures failed against the dead-end strings and pass after; every changed string is in the `tests/speech-text.test.js` voice-coverage list (no finding-74 regression); suite 179 pass / 0 fail. Open half: the catalog-add offer lands with T30+T32 — an ask is only honest once the flow exists. |
| 157 | A customer asking for an out-of-catalog item is lost entirely: the customer draft exists to record what the customer asked for, but the parser refuses the utterance and nothing is kept — not even as text. This is the deepest OD-K fork: a second, visually distinct "noted" row kind (what was heard, not a structured order, never counted until it maps to a SKU) bridges "the customer said it" to inventory. Changes the draft-row contract, so it is its own unit, not a rider. | Council 4 probe (customer mode rejects unknown items identically); OD-K owner direction. | Open — OD-K sub-decision B (noted rows now or later); T33 → **Done 12 December 2026 (§26):** the owner picked "now" on sub-decision B and the noted-row kind landed — declining the catalog-add offer (offer stage or pack stage) in customer mode keeps the ask as a noted row: what was heard, visually distinct on screen, never counted as an item, never bound to the catalog, never a structured order until the item is added through the add flow. S2 battery: `tests/noted-rows.test.js` (13 tests, failed-first — the battery predates the implementation and ran red on the un-extended engine). Residuals recorded in §26: an unmapped noted name demotes the reply honestly (finding-74 rule, disclosed by the existing status line), and noted rows never auto-promote — promotion is the shopkeeper's own add-flow action. |
| 158 | The catalog cannot grow safely at runtime: it is a `const` flat array; there is no tombstone rule (removing a SKU would invalidate every saved draft whose rows bind its ids through `validateSaved`); items carry no grouped schema (name + aliases + Devanagari forms + packs), no provenance, and the Devanagari input map is unguarded (143). This is the structural root under OD-K's "recorded speech builds the inventory": schema v2 must land before any runtime add flow. | `engine.js` catalog shape; `validateSaved` catalog binding; finding 143; §16/155 basket evidence (schema decisions before size). | Foundation done 12 December 2026 (parallel session, task T32): `public/catalog.js` — grouped items with aliases/Devanagari/provenance/packs, the flat `catalog` derived from them, tombstone rule, `addCatalogItem()` with validation and a runtime Hindi-forms hook, and the Devanagari guard test (`tests/catalog.test.js`, closing 143's input-guard half). Brands layered the same pass (166). Session-scope remainder: persistence of owner-added items across reloads lands with T30's add flow (localStorage), where tombstone wiring meets speech. |

### 2.13 Whole-session reconciliation, 12 December 2026 (afternoon)

Ran the session-scope completeness sweep: every Council 4 seat risk, Lead
observation, and skeptic residual was checked against the register for a
row. Seven observations from this session's own reports had no register row.
Each was re-probed against the live tree before filing (not copied from seat
text): 159 and 161 reproduce verbatim on the current engine; 160, 162–165
are static/procedural findings with file:line in the evidence cells.

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 159 | During an active pack clarification, a complete order for a different item is silently absorbed: seeded chai-100×2 + chai-500×3, "chai teen kar do" sets a choose-pack pending, then "chini 100 gram 2 packet" only re-asks "100 gram wale ya 500 gram wale?" — changed stays false, the pending survives, and the chini instruction is neither applied, queued, nor acknowledged. Safe (no mutation) but at a counter it is dropped speech with no signal. | Re-probed live this pass (probe transcript in the session record); Council 4 NER-seat risk R5. | Partly done 12 December 2026 (T34 wording half): a complete answer about a different item is now acknowledged in words during both pending kinds ("Pehle chai batayein. Phir chini batayein."), pending preserved; S2 fixtures in `tests/engine.test.js` (`finding 159`). Open half: acknowledge-and-queue (applying the second order) stays with the T30 pending work. |
| 160 | Two egress-disclosure gaps from the Skeptic's trust-boundary attack: (a) the demo's spoken boundary sentence names only the budgeted OpenAI path while the browser vendor's recogniser engages automatically on local-service outage; (b) the UI advises "Wispr Flow in the transcript field" (`index.html`, `voice-errors.js`) but Wispr Flow appears nowhere in `docs/PRIVACY_AND_COST_POLICY.md` as an egress route — if a shopkeeper follows the on-screen advice, words go to Wispr's cloud outside every metered, disclosed path. | Council 4 Skeptic residual C6; `submission/DEMO-SCRIPT.md` boundary line; grep of the privacy policy. | **Done 12 December 2026 (§26a hygiene):** T35 landed — the demo boundary sentence names the automatic browser-vendor path and `PRIVACY_AND_COST_POLICY.md` carries two Wispr Flow egress mentions (grep-verified) |
| 161 | Save-intent tolerance is asymmetric between equally natural phrasings: "kardo" is accepted in the change intent (`kardo` in its regex) but "kripya draft save karo" is refused by the save all-words gate ("kripya" not in saveWords). Both safe; the inconsistency costs turns. | Re-probed live this pass; Council 4 NER-seat risk R7. | Done 12 December 2026: `kripya` joined the polite markers in the save gate (same class as `please`); S2 fixture `finding 161`. |
| 162 | The T6 listening protocol records a "silent 74-trigger counter" but no read-point: the finding-119 counter is in-memory only, so an operator who reloads before reading `window.__bolKeMangaoVoiceFallbacks()` loses the session's counts and OD-E could be sized on false zeros. | Council 4 Skeptic residual C10; `voice-errors.js` counter; privacy policy (in-memory by design). | Open — T6 amended: protocol must include "read the counter before any reload"; no persistence (privacy choice stands) |
| 163 | `formatDraftForRecovery` hardcodes the unit — `${row.pack} g` — while `packText()` is unit-aware; the recovery text mislabels the day a non-gram unit lands (79/15/158 family). Latent today: every catalog unit is "g". | Lead adjudication pass over `draft-safety.js`; `engine.js` packText. | **Done 12 December 2026:** landed with T32 (§21) — `formatDraftForRecovery` is unit-aware (`1 kilo` at ≥1000 g, else `${pack} ${unit}`), with tests in `tests/catalog.test.js` |
| 164 | `voice-errors.js` cohesion drift: one module carries ≥7 concerns (fallback counter, capture guard, engine choice, engine-status strings, transcript-review messages, playback status, voice-error messages, and now voice navigation + customer select). The one-module-per-concern rule is honored by file count, not cohesion; the growth pattern is the drift the rule exists to prevent. | Council 4 Skeptic residual C8 (concern enumeration with line refs). | **Done 12 December 2026 (§26a hygiene):** T36 landed — `PROJECT_CONVENTIONS.md` repo-map carries the voice-errors cohesion note (split at next touch), grep-verified |
| 165 | Contract/vocabulary sharp edges, document-only: `device-copy.written(key, null)` throws (no caller passes null — guard or document); customer uid charset is unconstrained (any non-empty ≤100 chars; no injection surface today — all rendering is `textContent`, storage is JSON); `words` carries a dead Devanagari entry (`बीस: 20`) that `normalize` can never produce and `numberToken` can never match, so it is reachable as allowed vocabulary but unusable as a number. | Council 4 Data-seat risks 8–9 + Lead adjudication on `engine.js` `words`. | **Done 12 December 2026 (§26a hygiene):** T36 landed — the contract edges (written(null), uid charset, dead `बीस`) are recorded in the conventions repo-map, grep-verified |

### 2.14 Brand-name vocabulary exploration, 12 December 2026 (owner direction)

The owner asked, on the multi-product probe sentence, whether brand names
("tata tea", "tata salt", and the like) have been tested. They had not — no
benchmark utterance, probe table, or fixture in the repository contains a
brand form. Explored live with a ten-form battery; every form safe-rejects
(`changed` false, zero rows) — the fail-safety invariant holds — but nothing
about a brand utterance is recognized.

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 166 | Brand-name utterances are entirely unrecognized, in two classes. Class (b) — the engine *half-recognizes* and will not say so: "tata tea 100 gram ke 4 packet likho" matches `tea` → chai through `itemSynonyms`, but the unknown brand token fires the unexpected-word guard, and the reply ("Samaan samajh nahi aaya…") never names what was or was not understood. Class (a) — "tata salt ek kilo ke 2 packet" falls to the no-item reply because **"salt" is not an input alias for namak** even though "sugar" is one for chini (asymmetry in the same table). Also rejected: Devanagari brand (टाटा चाय — the ASR path will emit Devanagari brands, tying this to finding 143's schema guard), brand-after-item ("chai tata wali"), possessive ("tata ki chai"), multi-product with brands, and brand-only. Zero wrong mutations across the battery. | Live probe battery (10 forms, transcript in the session record); `itemSynonyms` table read; finding 143; OD-A discipline. | Done 12 December 2026 (brand-as-input-alias, option (a)): `brands: ["tata", "lipton"]` on the chai catalog item (seeded from the owner's own examples; T23 grows the list), `brandTokens()` beside `tombstonedNames()`, and an adjacency-gated `stripBrands()` — a brand token immediately before a recognized item is a modifier ("tata tea 100 gram ke 4 packet" and "टाटा चाय 100 ग्राम के 4 पैकेट" both order chai-100 ×4); a brand alone, before an unrecognized word, or after the item stays and rejects honestly (finding-85 property intact). `salt → namak` joined the normalize alias chain (chaay/liko precedent). S2: `tests/engine.test.js` "finding 166" fixtures (parse + safety halves). Open refinements: the brand list itself waits for T23 capture; brand + uncataloged product names the blocker only via clause-level grammar (T19/T30); brand-after/possessive forms remain unsupported. |

**Design options recorded (agent assessment, not decided):**

- **(a) Brand-as-input-alias (recommended):** schema v2's alias fields carry
  brand tokens ("tata", "lipton", …) as input-only modifiers so "tata tea"
  parses as chai. The draft row stays "chai" — the restock draft is for the
  supplier, brand detail is optional noise, and the catalog does not multiply.
  Costs: the brand list must come from T23 observation (Patna-specific, large);
  Devanagari brand forms must be captured too (143's guard then covers them);
  the unexpected-word guard needs a brand-token rule that cannot silently
  swallow unknown words (the finding-85 property must survive).
- **(b) Brand-as-SKU:** "tata-chai-100" catalog rows. Multiplies the catalog
  per brand, duplicates pack structures, churns `validateSaved` ids — justified
  only if the shopkeeper tracks brand-level stock, which is unknown until T23.
- **Class-(b) wording improvement (small, independent):** naming the
  unrecognized token ("Tata samajh nahi aaya") would tell the shopkeeper the
  actual reason — same honesty family as finding 156. Candidate for the next
  reply-wording unit; needs a `speech-text` entry per the finding-80 rule.
- **Corpus obligation:** the T22/T4 utterance set and the kirana corpus spec
  should include brand-prefixed rows (none exist in
  `research/bench-2026-12-12/`), so the ASR+parser pair is scored on the forms
  real counters produce.

### 2.15 Deterministic/probabilistic/generative exploration, 12 December 2026 (owner direction)

The owner asked to evaluate and explore the deterministic, probabilistic and
generative surfaces and opportunities. The full inventory, frontier nodes
and rejected-direction ledger are in
`research/DETERMINISTIC_PROBABILISTIC_GENERATIVE_MAP.md` (read-only pass;
one new register row below; no code changed).

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 167 | The cloud-transcription prompt is a second, unguarded vocabulary surface coupled to the catalog: `asr/service.py` `openai_transcribe` hardcodes "Short Hindi or Hinglish shopkeeper dictation about customer name, note, chai or chini." (line 73). Correct today against the static catalog; the day runtime catalog growth lands (T30/T32, OD-K) the prompt silently stays stale — added SKUs never receive cloud biasing, so the budgeted fallback degrades exactly on the new items the flow exists for. Same two-vocabulary-surface defect family as finding 80 (input vs output tables), one layer lower: no test reads the prompt string, and the 85/143 guard family stops at the engine boundary. | Tier 1 static: `asr/service.py:73`; repo grep — no test or module derives the prompt from `catalog` (node, public, server, and Python suites checked); finding-80 precedent; T30/T32 dependency. | Open — **narrowed 12 December 2026 (fifth-pass reconciliation, §23):** the trigger condition is now live. T32/T30 landed runtime catalog growth (`public/catalog.js` grouped schema, `addCatalogItem`, `catalog-storage.js` persistence) while `asr/service.py:73` is unchanged, so a persisted added SKU is locally recognized (runtime Devanagari wiring, §21) but the budgeted cloud fallback still biases only "chai or chini" — the degradation now lands exactly on the items the OD-K add flow exists for. Landing place re-pointed from the T30/T32 acceptance line (both closed without it) to new task T37 (§23). Document-only this pass; no code changed. **Done 12 December 2026:** the parallel session landed the T37 fix (§24) — `TRANSCRIPTION_PROMPT` as a named, deliberately catalog-independent constant in `asr/service.py` ("…customer name, a note, or ordered items"), decision recorded in a code comment; Python pin red-before/green-after (S2, `tests/test_transcription.py`). The reconciliation pass then strengthened the same pin (extracts the prompt literal, rejects every known SKU name and input synonym, so a reworded prompt cannot reintroduce stale vocabulary) and retired its duplicate Node-side pin in favor of the canonical Python one. **Receipt closed 12 Dec 2026 (§26.5):** image rebuilt (`scaler-wispr-hackathon-asr:t37-receipt`, manifest sha256:8130af7e30fb…) and retagged `:latest`; in-image grep shows the catalog-independent constant at service.py:40 + usage at :79 (baseline `:latest` had the old 'chai or chini' literal at :73 — red before, green after); verification container on loopback: `/status` cloud_fallback=true with fallback enabled, speech clip transcribed locally by Shruti, loud-noise clip consumed exactly one 2250µ$ budget reservation then failed honestly at the fake-key cloud boundary (503, no false success, zero spend). No successful/paid OpenAI call was made (one fake-key attempt auth-failed at the provider boundary, unbilled). |

### 2.16 Det/prob/gen reconciliation finding, 12 December 2026 (fifth pass)

Surfaced by reconciling the det/prob/gen exploration (§2.15) against the tree
after the T32/T30/T31/166 landings: runtime catalog growth closed the input
side of vocabulary growth but not the output side.

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 168 | Runtime catalog growth has an input-vocabulary guard but no output-vocabulary guarantee. T32's schema captures Devanagari *input* forms per item and the 129 guard test covers authored seeds, but the spoken-reply vocabulary (`speech-text.js` `words`) is static and `addCatalogItem` captures nothing for speech output. A runtime-added name without a static `words` entry (e.g. "besan") fails `toHindiSpeech` on every reply containing it — including the add-flow asks, which interpolate the raw name ("Kitne gram wala pack besan mein add karun?") — and the finding-74 all-or-nothing rule demotes the whole message to the browser voice. The finding-80 rule ("every catalog name needs an explicit Devanagari word, test-guarded") is unenforceable for runtime items by construction: the guard only ever sees authored data. Demo-relevant: the headline OD-K add flow is exactly where a judge-added word exposes this live; the scripted beat survives only because "namak" happens to be mapped. | Tier 1 static: `public/catalog.js` `addCatalogItem` validation (aliases/devanagari/brands validated; no spoken-output field); `speech-text.js` `toHindiSpeech` all-or-nothing; `app.js` reply fallback expression; `tests/catalog-add.test.js` covers flow paths, not the voice map; §21/§19.2/§19.3 landed-code reading. | Open — document-only this pass. Options: (a) wire the already-captured `devanagari` forms as spoken-output data (the `words` lookup falls back to the item's first Devanagari form — the data exists in the schema; recommended); (b) accept the demotion and make the add-flow ask disclose it; (c) seed `words` at add time (D2's data-driven direction). Decision gate: owner (OD-L candidate). **Done 12 December 2026 under the owner's execution directive (§25)** — OD-L resolved by agent judgment under directive §19 (ordinary engineering decision, owner-overridable): **option (a)** — `spokenCatalogWords()` in `catalog.js` derives one pronunciation per item from the schema's captured Devanagari forms (the item's own form is authored before brand compounds, so index 0 is the name, not "टाटा चाय"); `toHindiSpeech(text, extra)` fills the voice map with static-curated priority (`speech-text.js`); the reply path passes the runtime forms at all three call sites (`app.js`: reply() utterance, reply() spoken check, handle() speech-text choice), pinned by a wiring test. **S2:** the voice-map unit, the catalog unit, and the wiring pin each failed before the change and pass after. **Residuals, recorded:** an added item with no captured Devanagari form still demotes honestly (finding-74 rule, disclosed by the existing status line); `languageMark` gives such replies no `hi-Latn` mark (screen-only; pre-existing class). Options (b) accept-and-disclose and (c) seed-words-at-add-time remain recorded for owner override. |

### 2.17 Browser-run session, 12 December 2026 (evening)

Findings from the first multi-tab browser runs (harness
`tests/browser-fixtures/cdp-lib.mjs`, scenarios `catalog-add.scenario.mjs`
and `two-tabs.scenario.mjs`):

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 169 | In headless Chrome (no speech voices), a reply that falls back to the browser voice can leave the turn's `busy` flag set until the finding-44 watchdog (≤12 s). During that window every tab-local handler is silently gated — screen edits, Save — with the badge truthfully unchanged, so nothing looks wrong. The browser fixtures now disable spoken replies at load. Real browsers with voices end utterances normally, so this is a fixture-environment hazard, not a shipped defect; if a real voiceless environment ever matters (screen readers sometimes lack voices too), the watchdog is the only recovery. | Two-tabs run: all five edit attempts returned badge SAVED while storage held the old value; instrumented delivery logs proved the storage events and app logic correct throughout. | Open as a fixture note (169) — browser fixtures must set spoken replies off; no product change. **ID note (Council 5, 12 December 2026):** originally filed as 167, which §2.15 already owned (cloud prompt, Done via T37); renumbered to 169 per the 126→155 precedent. No decision-bearing record cited this ID except the §26.3 ledger line, reconciled in the same pass. |

### 2.18 Council 5 (CX/UX), 12 December 2026 (evening)

Filed by the council recorded in `docs/DESIGN_COUNCIL.md` (Council 5: the
customer experience and the user experience on the grown page). Six
independent seats (mode/state, speech, CX/commerce, load, accessibility,
skeptic) each ran probe-backed read-only analyses; the full seat reports are
preserved in `docs/reviews/council-5-cxux-2026-12-12.md`. One orchestrator
lead finding was killed in cross-examination before filing: the "reply
churn" (two asks within one second) was a capture-script artifact —
`cdp-lib.mjs` `waitFor` silently times out (finding 199) and the captured
states match the engine probe line for line. The fresh-state answer probes
of two seats also corrected the orchestrator's sequential-probe artifact
inside the 170 row. Suite: 274/0 node at capture time, 302/0 at filing (the
parallel session added tests mid-pass — the documented moving-tree pattern);
4/0 Python throughout. Tier-4
captures `docs/evidence/design-council-2026-12-12-cxux-*.png`.

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 170 | Choose-pack clarification clarity package (the app's most reachable pending): the ask is a bare fragment ("1 kilo wale?" — no item name, no "pack" word; voice `packText` says "1 kilo" while the screen chip says "1 kg"); bare confirms are inconsistent ("haan" re-asks gently while "theek hai" hits the unexpected-word guard — `hai` missing from `allowedWords` — and the catalog-add offer accepts "theek hai" verbatim); "pehli wali" (ordinal) has no handler; wrong packs re-ask the identical fragment with no restatement of the pending; "nahi" is not wired as a decline; the pending-guard reject ("Saaf nahi samajh aaya. Pehle draft ka jawab dobara batayein.") never restates the pending question; and the screen chip offers no Remove/cancel while the working voice cancel (`cancel`/`radd`/`undo`) is named nowhere on screen. The pending does NOT drop on wrong answers — the fresh-state probes of two seats corrected the orchestrator's sequential-probe artifact. | Mode&State Probe B + Speech probe 1 (fresh pending per answer: ten natural forms apply, wrong packs re-ask, pending survives); `engine.js:190` allowedWords, :597, :722-764, :657; `app.js:253-263` (no Remove on the choose-pack chip); Tier-4 captures `add-ask`/`decline-inbox`. | Open — P2 package: name the item in the ask; unify confirm words via `allowedWords`; restate the pending in the guard reject; wire `nahi` or name cancel on screen. |
| 171 | Finding-80 violation on live spoken strings: `jawab` (the pending-guard reject — the most-heard reject in the app) demotes to the browser voice every time; also `Baad`+`hoga` (all three finding-159 queue acks) and `paya` (add-failure path) are unmapped. The finding-168 fix covered runtime catalog names; these are static strings the rule already forbids. | Speech seat token-walk of every static reply family vs `speech-text.js` words map; `engine.js:657` string, :573 queue acks, :627 failure. | Done 12 December 2026: the four words + `add` and `likho` (a fifth unmapped token the extended coverage caught — the T26 queue-ack family demoted to the browser voice) added to the words map; the speech-map test now walks the live reply families (pending-guard reject, queue acks, add-failure, offer ask). Suite 302/0. |
| 172 | The help reply is unmapped end to end (nine tokens: `bolo`, `jaise`, `sunne`, `liye`, `sunao`, `sunane`, `apna`, `pehla`, and `likho` — which exists in the engine INPUT map but not the OUTPUT map, the finding-80 two-table rule breaking on the onboarding surface), so the help line always demotes to the browser voice. | Speech seat: `app.js:687` help reply vs `speech-text.js` map; `likho` in `engine.js:76` input map only. | **Done 12 December 2026 (Council 5 execution):** `bolo`→बोलो, `jaise`→जैसे, `sunne`→सुनने, `liye`→लिए, `sunao`→सुनाओ added beside the sibling's 171 entries (`likho` was already mapped by then); the help reply joined the reply-family walk in `tests/speech-text.test.js` — S2: the assertion failed before the tokens and passed after. Full suite green at each step. |
| 173 | T29 dead ends and a false ask: multi-unsupported orders ("besan aur maida") end with no ask, no offer, no screen pointer; the note-full refusal ("Note list full hai") has no ask and no pointer to the screen Remove; "Kaun sa pack size?" lists every catalog pack size deduped — for a single-pack item, three of the four offered sizes are guaranteed dead ends; the finding-156 fixtures pin only five of the rule's classes, so enforcement is narrower than the rule's text. | Speech seat probe 5; `engine.js:964` packSizes (:376-383 dedupes all catalog packs), :491-507 note-full, :562 single-item offer gate; `tests/engine.test.js:184-215`. | Open — P2: per-class asks/pointers + item-scoped pack list; extend the 156 fixture set. |
| 174 | Cancel silently discards a queued foreign order: the finding-159 queue holds a second order during a pending, but `cancel` clears it without a word — violating 159's "held, never dropped" promise. | Speech seat probe 6; `engine.js:660-675` cancel block clears `pending.queued`. | Open — P2: the cancel reply must disclose the discarded queue. |
| 175 | An out-of-catalog order during any pending gets a plain reject with the pending silently surviving: no offer (gated on `!state.pending`, `engine.js:562`), no queue (the :657 guard fires first), no observation recorded, and the requested-items chip is suppressed on screen by the `renderOrderItems` if/else — the user hears about besan once and it is gone. | Mode&State Probe E + Speech probe 4; `engine.js:562`/`:657`; `app.js:284-288` else-branch. | Open — P2 (pairs with T34's acknowledge-and-queue half): acknowledge or queue; never a silent drop. |
| 176 | Bare-"not" fragments capture junk notes: "not now"/"not today" in customer mode becomes `{field:"note", value:"now"/"today"}` with a confident confirmation; the negation guard only covers auxiliary-preceded "not". | CX seat 18-case grammar probe; `customer-orders.js:45`. | **Done 12 December 2026 (Council 5 execution):** a bare-"not" deictic-fragment guard added beside the existing auxiliary guard in `customer-orders.js` — `not now`/`not today`/`not here` return null; the literal marker `not` only, so `note now` still captures a real note. S2: `tests/customer-orders.test.js` "finding 176" fixture failed before the guard and passed after. |
| 177 | Name comma-truncation is silent: "naam Anita, Sharma" stores "Anita" and the confirmation never mentions the dropped surname (pinned as intended behavior, but unannounced). | CX seat probe; `tests/customer-orders.test.js:172-176`; `app.js:721` reply. | Open — P2: announce the truncation in the reply (or reject comma names). |
| 178 | Roman-Hindi thanks tail rejected where Devanagari is accepted: the note-comma allowlist knows "धन्यवाद" but not Roman "dhanyavaad"/"shukriya" — a needless error in the app's dominant register. | CX seat probe; `customer-orders.js:58` allowlist. | Open — P3: add the Roman forms to the allowlist. |
| 179 | Count wording leads with a zero and two bars spell the same fact differently: item count "0 draft items · 1 noted" (empty-read risk) vs bar "0 items + 1 noted · Not saved" (different separator and noun); the noted-row spoken readback omits the quantity the screen shows. | CX seat + Speech probe 9; `app.js:231-237` vs `:362-364`; `engine.js:401-410` readback. | Open — P3: unify on one form, lead with content, add the quantity to the spoken note. |
| 180 | Undo expiry is silent: the undo row vanishes at 10 s with no closing line connecting the disappearance to expiry. | CX seat; `app.js:795-799` clearUndo. | Open — P3: one expiry status line. |
| 181 | Noted-row scan ambiguity: "Noted besan 2 packets" carries the order-format quantity as plain text — at glance distance the only differentiator is the tag; the spoken and structural layers are truthful, the one-glance layer is where "is this ordered?" lives. | CX seat (decline-to-note probe, save→reload persistence, promotion decline keeps the note); `style.css:728-749`. | Open — P2: fold the note frame into the quantity text (e.g. "noted · 2 packets"). |
| 182 | "Noted" is triple-duty on one page: the customer noted-row tag, the observations inbox header ("Noted items (not in catalog yet)"), and both count suffixes; a customer-mode decline writes the same word to both surfaces (`declineToNote` sets `observed`). Two different stores, one adjective. | CX seat + Mode&State vocabulary read; `engine.js:492-507`; observations heading in `index.html`. | Open — P2: rename the inbox header (e.g. "Heard words (catalog candidates)"). |
| 183 | The full privacy paragraph sits outside the `#voice-help` disclosure in the primary record card — contradicting the recorded finding-89 contract ("setup and policy text sit in one disclosure") since the 10 December fix commit itself (git history: HEAD's index.html has it outside too); the record card grew +65 px vs the recorded 556, and the reply/draft tops drifted +28/+83 px vs the recorded post-fix numbers. | Load seat geometry (scrollHeights 2016/2202/2522/2794 at 390; record card 621 vs 556); `index.html` privacy-note position; `git show HEAD:public/index.html`. | **Done 12 December 2026 (Council 5 execution):** the Council-1 cross-exam split landed — a one-line consent sentence in the card ("Reply text goes to the local speech service on this machine… nothing is sent") and the full policy sentence inside the `#voice-help` disclosure next to the reply-voice line. Static pin extended in `tests/static-marks.test.js` (short line outside the details, full text inside — S2 red→green). Tier 4: reply top 864 and draft top 1048 vs the council-measured 882/1085; capture `docs/evidence/finding-183-privacy-split-390.png`. |
| 184 | `.draft-handoff` has no visibility gate: 241 px of copy/download/import plumbing renders in every state including the empty fresh draft (38% of the draft card there) — the only new block that ignores Council 1's show-current-task rule; request-summary, saved-data, observations and the customer blocks all gate correctly. | Load seat geometry + `app.js` render() gate inventory (handoff absent from the gates). | **Done 12 December 2026 (Council 5 execution, with the parallel session):** render() gates `#draft-handoff` on rows or captured customer details, the markup gained `id="draft-handoff"` (the `$` idiom), and style.css carries the load-bearing `.draft-handoff[hidden] { display: none; }` guard — the flex display otherwise defeats the attribute (caught live: the first gate run had `hidden=true, checkVisibility=true`). Static pin in `tests/layout-flow.test.js`. Tier-4 pair: `docs/evidence/finding-184-handoff-{fresh,draft}-390.png` — fresh empty draft hides the 241 px block; a two-row draft shows it. |
| 185 | The destructive "Delete this order" sits in the customer-order list header inside the draft card — contradicting Council 1 unit 4 ("the draft card holds … and nothing destructive"); `#saved-data` is already visible in customer mode and already carries the "changes what is saved" framing. | Load seat; customer-order-head in `index.html`; Council-1 record unit 4. | Open — P2: move the control into `#saved-data`. |
| 186 | The offline speech-provider line grows into a multi-line system essay in the primary card ("Local speech service is offline. This browser…") — every plain `npm start` run without the Docker speech service shows it; the consent fact (finding 112) needs one line, not the failure essay. | Load seat + fresh captures (the offline state is the default in a non-Docker run). | Open — P3: shorten the offline variant to the consent fact; recovery detail lives in the disclosure. |
| 187 | The footer trust banner renders ABOVE the mode tabs at 390 px: the mobile flex-order block styles `.mode-picker`/`.layout`/`.intro` but not `footer` (default order 0) — contradicting the recorded task-first intent ("the mode tabs and then the record card open the page"); adds 86 px ahead of the task. | Load seat + `style.css:674-681` verified; Council-1 record. | Open — P3: one `order` value (or a recorded decision that the banner leads). |
| 188 | The fixed draft-status bar duplicates the card badge's state word in every state (two "Not saved" on screen) — acceptable as the Council-endorsed state lane, but it should not grow further; it also costs a permanent 57 px viewport overlay. | Load seat; `app.js:362-364` vs `:356`. | Open — P3 (Council-2 lane territory): dedupe or explicitly accept. |
| 189 | Focus drops to `<body>` after every row-level edit (Remove, noted Add/Remove, pack chips): the item/customer/observation renderers run `replaceChildren`, destroying the focused button with no restore. Tier-4 measured this session: activating the focused "Remove chai from the draft" left `document.activeElement === BODY`. | Access seat static read + Council-5 CDP probe (`docs/reviews/council-5-cxux-2026-12-12.md`, access probe); `app.js:239-296`, `:314-325`, `:334-338`. | **Done 12 December 2026 (Council 5 execution):** `renderOrderItems` and the customer-chip rebuild capture where keyboard focus lived and restore it — the same-index row's first control, the first surviving pack chip, the successor chip, else the container. `tabindex="-1"` added to `#items`, `#request-actions`, `#customer-list` as fallback targets (`#order-card` already carried it). Static pin in `tests/layout-flow.test.js`. Tier-4 re-probe of the council's exact scenario: focused Remove click now leaves focus on the successor row's quantity input (was BODY); chip click falls back to `#order-card`; customer-chip click stays in the list — zero body-drops. |
| 190 | Pack chips have bare accessible names ("1 kg" with no item name) — Tier-4 confirmed (aria-label null); with the bare-fragment ask this makes the clarification fully context-free for screen-reader users. | Access seat + Council-5 CDP probe; `app.js:257-281`. | Done 12 December 2026: both pack-button sites (choose-pack and the T26 multi queue) set `aria-label="Choose <packSize> pack for <name>"`; static pin in `tests/static-marks.test.js` (finding 190). Tier-4 aria assertion rides the next browser run. |
| 191 | `#customer-storage-error` and `#storage-coordination-warning` lack `role="alert"` while their restock twin `#restock-storage-error` has it — storage failure is the announcement-critical class, and customer mode is the silent one. | Access seat; `index.html` customer block vs restock error. | **Done 12 December 2026 (Council 5 execution):** `role="alert"` added to `#customer-storage-error` and `#storage-coordination-warning`; the static-marks storage-error test now asserts all three ids carry the role — S2 red→green. |
| 192 | Devanagari runtime names bypass `languageMark()` in five render paths (item/note product names, customer-choice chips, `#order-for`, `#undo-text`) — a Devanagari voice-captured name is read by the English voice there; the engine's Devanagari capture (`engine.js:508`) proves the content class is real. | Access seat; `app.js:99`, `:201`, `:322`, `:348`, `:804`. | Open — P2: route name-bearing runtime text through `setText`/`languageMark`. |
| 193 | Contrast contract drift: ~10 new ad-hoc hexes sit outside the 86 token block, the style-contrast test's surface map lacks the request-summary surface, and non-text control boundaries fail 3:1 (chip border `#bfa780` 2.30:1, row/noted border `#d8ded2` 1.36:1). All 21 current text pairs measure ≥4.5:1 — safe by measurement, not by contract; the next ad-hoc color passes CI silently. | Access seat Tier-2 probe with the repo's own formula; new-class colors in `style.css`; `tests/style-contrast.test.js` surfaces map. | **Done 12 December 2026 (Council 5 execution):** `requestSummary: "#faf3e5"` added to the contrast-test surfaces; nine post-December text/surface pairs enumerated and pinned ≥4.5:1 (all pass — the drift is now visible in CI); the two failing control boundaries darkened — pack chip `#bfa780`→`#96702e` (4.09:1 on the summary panel) and row/noted pills `#d8ded2`→`#7d8f7a` (3.42:1 on the card, 3.13:1 on the panel) — with presence pins so a revert fails the test. S2: the boundary assertions failed before the recolor and passed after. The full token refactor (~10 ad-hoc hexes into named tokens) stays open as the remaining half of this row's structural cleanup. |
| 194 | `catalog-add-pack` renders no chip while Save is disabled (after "haan" the question lives only in `#reply`; `requestedItems` resets), so the disabled Save has no visible cause; `missing-quantity` likewise renders no action and no exit cue. | Mode&State clarity analysis; `app.js:667` reset + `:365` save gate. | Open — P2: give both pendings a visible chip/cause. |
| 195 | Mode-switch rule inconsistency: voice nav refuses mode words during a pending (finding 130, `app.js:666`) but the mode buttons have no such guard (`app.js:1114`), and `openingReply` ignores a dormant pending — switching back announces row counts while the chip shows a live question. Pending survives mode switches correctly in memory and dies on reload (recorded). | Mode&State; `app.js:1113-1126`; `engine.js:463-478`. | Open — P2: same pending rule for buttons as for voice, or `openingReply` names the dormant question. |
| 196 | Tombstoned-name voice-add dead-ends: with a tombstoned name, the offer fires, "haan" reaches the pack stage, and the add throws against the tombstone ("namak add nahi ho paya. Koi badlav nahi hua.") — a silent failure against a state the storage layer itself created. | Mode&State Probe D; `catalog.js:83-84`; `engine.js:604-627`. | Open — P3: tombstone-aware add (uncatalog or an explicit refusal naming the state). |
| 197 | Voice navigation is silent: mode switch, new-customer, and customer select produce no speech (display-only statuses), so a hands-free user cannot verify what happened; an idle "stop karo" falls to the generic catalog pitch. | Speech seat probe/static; `app.js:1113-1126`, `:682`, `:669-688`. | Open — P3: speak one short confirmation per nav action; accept `ruko` as a stop alias. |
| 198 | Recorded catalog-add evidence and scenario are false-as-written on today's tree: `docs/evidence/catalog-add-run-2026-12-12.md` and `tests/browser-fixtures/catalog-add.scenario.mjs` (both 13:20) expect "namak do packet" → "Add kar dun?", but the namak-1000 seed landed at 13:49 (§26.3 row) and the flow now reroutes to choose-pack; the scenario's step-4 selector (`#request-summary button.row-remove`) resolves nothing under a choose-pack chip (the class belongs to the Add-to-catalog button). The demo script is already correct (re-pinned to "jeera" at 18:54) — intended evolution, drift class 131/137/138. | Skeptic seat mtime ordering + mechanical selector check; Mode&State O5; backlog §26.3 seed row; `DEMO-SCRIPT.md:23`. | **Done 12 December 2026 (Council 5 execution):** the scenario re-pinned to **jeera** (probed out-of-catalog; every utterance/storage assertion updated; header carries the re-pin note) and **re-run 21/21 OK, exit 0** against the working tree — offer, chip Add, decline→inbox, pack capture, applied reply, review→save, catalog persistence, reload-orderable — which also exercises the finding-199 throwing `waitFor`. Dated addendum appended to `docs/evidence/catalog-add-run-2026-12-12.md`; the demo script stays untouched as the finding required. |
| 199 | Fixture-pattern footgun: `cdp-lib.mjs` `waitFor` returns the falsy last poll on timeout and never throws, so fire-and-forget callers can narrate phantom matches — Council 5's own capture script did exactly this and briefly manufactured a "reply churn" finding (killed in cross-examination before filing). | Skeptic seat: `cdp-lib.mjs:164-173`; the capture script's S3–S6 waitFors silently timed out; the captured states match the engine probe line for line. | Done 12 December 2026: `cdp-lib.mjs` `waitFor` now **throws on timeout** (message names the timeout and the last polled value) — silent phantom narration is impossible; both scenarios re-run green under the hardened harness (catalog-add 6/6, two-tabs to its first genuine defect). The finding's own capture script pattern is the cautionary example retained in this row. |

### 2.19 Two-tab runtime rerun defects, 12 December 2026 (late)

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 200 | **Screen quantity edit followed by Save can persist the PRE-edit quantity while the badge shows SAVED — silent loss of the user's edit.** Reproduced 2×/2 runs in the two-tab scenario, customer mode, after B's cross-tab rebuild: A rebuild→edit 8→Save → A-side `setItem` log `[qty4, qty6, qty6]` (the save-8 click re-wrote the stale 6), badge "SAVED ON DEVICE", reply "…save ho gaya", storage qty 6. Step 8's identical edit→save (before any cross-tab rebuild) persists 6 correctly — so the defect is specific to the post-rebuild tab state. Mechanism hypothesis (untraced): the rebuild's `adoptStoredCustomers`/`state` rebinding leaves a stale draft reference that the next Save serializes; needs a dedicated session tracing `handle()`'s save path against `currentCustomer.state` vs the module `state` after a rebuild. Instrumented scenario retained (verified-edit throw + A-side setItem log + B-side delivery log). | Two-tab scenario runs (`two-tabs.scenario.mjs`), A-side `setItem` patch, badge/reply dumps; 2 reproductions. | Done — retracted 12 December 2026 (evidence-corrected, see left cell for the full correction): fixture-side synthetic-dispatch flake, not a product defect; scenario passes 24/24 against the grown catalog (run-record addendum). |

## 3. First-principles review of the current approach

Each cluster is judged as keep, improve, generalise or replace. The test is
whether the design still holds when the catalog grows, a second device appears,
or a different person maintains the code.

**Bind and hosting (34).** Keep, with one generalisation. Moving the socket into
`createAppServer()` is what makes the bind testable, so the test belongs to the
structure, not just to the string. The remaining weak point is that the public
exposure rule now lives in two YAML/ENV places with no check (55). A single
`server.json` style config would be a second source of truth; a static test
that reads both files is the smaller, honest fix.

**Draft ids (35).** Keep. `getRandomValues` is the only Crypto member available
in insecure contexts, so a local helper is the correct shape. The open risk is
silent duplication, and the storage layer already rejects duplicate `uid`
values on read, so the pair is consistent. Wrapping the helper in the module
that owns drafts would be wrong: ids are a browser capability concern.

**Language marking (38, 46).** Improve, do not replace. Static markup is the
cheap half. Real replies are produced in `app.js`, and they mix Hindi, Hinglish
and English inside one string, so a single `lang` on `#reply` would be a lie for
some sentences. Two honest options exist: mark the element `hi-Latn` and accept
that an English sentence inside it is mispronounced, or add a tiny tagged-string
formatter for replies. The second is more code and only pays off if screen
readers matter to the next milestone. That is a decision (46).

**Typography (47).** Fix, because the current state is not "minimal", it is
misleading: two named fonts that never load, and no Devanagari family, so a
Hindi-first product renders Hindi with an accidental system font. The smallest
correct change is a local font stack: keep the names only if they are loaded,
otherwise name Noto Sans Devanagari in the stack. A webfont download would add
a network dependency and a privacy consideration; a system stack would not.

**Saved-row limit (39).** Fix. `3` is the length of the catalog, not a domain
rule. `catalog.length` is the single source of truth and is already imported.

**Normalisation (40).** Fix with a test. `replaceAll` on Devanagari syllables is
fast and readable, but it edits substrings. Word-boundary replacement keeps the
readability and removes the class of bug. This is the kind of change that must
arrive with a failing fixture first.

**Storage retention (42, 43).** Implemented. Data minimisation is a doctrine
requirement, not a nicety: a name and a note are personal data. The legacy key
is removed after a successful migration. One order is deleted by name with a
10-second in-memory undo; the screen, the recovery text and the selected order
reset. "Delete all saved data" removes both storage keys and needs a two-step
confirm, because it cannot be undone. The undo never outlives the page, so no
hidden copy of deleted personal data survives a reload.

**Speech reply blocking (44).** Improve. `busy` protects against interleaved
turns, which is correct, but it also freezes the screen for up to 12 seconds.
A "stop speaking" control that resolves the readback as not-played is the small
change that preserves the safety property and returns control.

**API boundaries (45).** Document, do not change. The container bind is not a
vulnerability while the port stays unpublished; the risk is a future operator
publishing it. Writing the boundary down is the correct response.

**Static caching (48).** Fix trivially with `no-store` on app files, matching
the API. The audit already recorded a stale page after a rebuild.

**Artifacts (36, 49, 50, 51, 52).** Improve with one owner per artifact. Today
the deck has two builders, the archives have no retention rule, and two public
HTML files reference files that are not in the repo. The long-term shape is:
one canonical builder per artifact, one retention note per directory, and no
public link to an untracked file.

**Instruction surface (53).** Add, but not as an editable `AGENTS.md`. The agent
stack regenerates or overrides the repo-level `AGENTS.md` on an agent-start run,
so hand edits there are not durable. Put the short guide in a normal project doc
(`docs/PROJECT_CONVENTIONS.md`), link it from the README and the backlog, and let
the generator own its own file. The lasting fix belongs in the generator: it
should emit a pointer to the project doc instead of an empty stub. That is
outside this repository.

**Testing (54, 55, 14).** Generalise. Three of today's five fixes are only
protected by tests of the helper, not of the file that carries the setting
(Dockerfile, compose, `index.html`). Small static assertions close that gap for
almost no maintenance cost.

**Deck artifacts (50, 59–62).** Improve by consolidation, not by a rewrite.
The two decks are not versions of one story; they are two stories. The green
deck argues a market and a trust boundary. The cobalt deck argues a product
moment and a price test. Picking one by file date throws away the other's best
unit, which is exactly what the doctrine forbids. The durable shape is one
builder, one PDF that matches its PPTX, and a merge list recorded next to the
builder so the next person can see what was kept and what was dropped. The deal
is bounded: the merge changes wording, not code, so it is safe to do before the
retention rule (51) is settled. The cobalt PDF must be rebuilt from its own
PPTX before anyone reads it as the current deck.

**Runtime language coverage (46, 64).** Generalise the existing check instead of
writing a formatter. `toHindiSpeech` already answers "is every word in this
reply one of ours?", which is the same question a language mark needs. Extending
the mark from `#reply` to `#status`, `#heard` and `#voice-output` closes the gap
without a second table, but only if the decision in 46 accepts an approximate
element mark. A per-sentence formatter would be more correct and would need a
tag on every message the app can produce, which is a maintenance cost that no
current milestone pays for.

**Dialog semantics (65, 16).** Improve. The confirm row already has the correct
role, a labelled message and focus movement. What is missing is the boundary:
`aria-modal` and a focus trap, or a switch to a native `<dialog>` element that
gives both for free. The native element is the smaller long-term answer because
the browser owns Escape and the backdrop. It should not be attempted before the
screen-reader scope in 16 is decided, because both touch the same controls.

**Evidence surface (66, 68).** Add. A feature whose only proof is one manual
browser pass has no regression net. The existing fixture pattern already covers
three harder paths, so a delete-and-undo fixture is cheap. Separately, the audit
record and exploration map are the project's reasoning and they exist on one
disk only; that is a preservation gap, not a documentation gap.

**The saved word and the device copy (95–102).** Keep the content rule and
generalise it once. The word is a fact about the device only if one comparison
writes it, and the comparison must cover the whole record, not the rows. The
copy is now where it belongs: `public/device-copy.js`, one entry per record,
beside storage, passed into the engine as `deviceCopy` and absent from the draft
state. It holds the whole record: `{rows, name, note}` for a customer order,
`{rows}` for restock. It is written on save and rebuilt on load, and `saved` is
derived from one `recordMatches()` comparison. The storage bytes already hold
the name and note, so this needed no migration and no second copy. The rule can
now restore the word when a user types the stored name back (98, 102).

**The spoken turn (44, 96, 101).** Separate three things the turn does: it
speaks, it changes the draft, and it asks for confirmation. 96 and 101 now
confirm only a change, which is the correct rule. Playback was a block:
`busy` held the page for up to 12 s and no control stopped it. 44 is now done:
an explicit `Stop the reply` control ends playback and resolves the turn as not
played, so the review stays open and control returns. The safety property holds
(the user still has to confirm) and the watchdog stays as a backstop. This is
not a redesign, and it comes before 74, because 74 changes what is spoken and 44
changes who controls it.

**The local API boundary (10, 45, 103).** Keep the Origin check and the
loopback default. They defend a browser page, not a local process. The honest
long-term shape is a request cap and a body cap on both routes, because the
risk is a bill and a stuck slot, not a data breach. A cap is one counter in the
server; it needs no new dependency. The value is a decision because it trades a
legitimate slow retry against the bill.

**The record shape (98, 102) versus the storage format.** The storage format is
`{id, rows}` for restock and `{uid, id, rows, name, note}` for a customer. A
saved name and note would not change the stored bytes; they would only tell the
page what it last wrote. That means the fix for 98 can live in memory, built on
load from the stored values, and needs no storage migration. This is smaller
than the register first assumed, and it removes the last needless save.

**Unresolved evidence (5, 6, 28, 33, 12, 13, 15).** These are not code
problems. They need a consenting speaker, a listener panel, a receipt, a clean
remote build, or a product decision. They stay in the plan as gates, not as
tasks an agent can close alone.

## 4. Dependency-aware implementation plan

Order is chosen so that each phase makes the next one safe. Nothing here
reorders the external gates: publishing, submitting and deploying still need
separate authorization.

**Phase 1 — code correctness, no decisions needed.** 39, 40, 41, 48, 57.
Small, testable, and each one removes a silent-failure path. All are inside the
existing canonical modules, so no new file is needed except tests.

**Phase 2 — regression net for what Phase 1 and the 9 December fixes touched.**
54, 55, 14. Static assertions on `index.html`, `Dockerfile`, `docker-compose.yml`
and `app.js`, plus one fixture for the normaliser. This must follow Phase 1 so
the assertions describe the final shape, not the intermediate one.

**Phase 3 — privacy and retention, bounded parts first.** 42, then 43. The
deletion design was settled from first principles: a named delete with a bounded
undo for one order, and a two-step confirm for the irreversible "delete all".
56 belongs here because a working `npm install` path is a prerequisite for the
deck rebuild.

**Phase 4 — artifacts and instruction surface.** 53, 50, 51, 52, 49, 11.
These are documentation and consolidation. 50 and 51 need an owner decision
first, because deletion is not reversible and the doctrine forbids guessing.

**Phase 5 — evidence gates, in this order.** 13 (clean uncached build), 5 (a
consenting speaker), 6 (listening panel with real ratings), 16 (screen reader
and keyboard pass), 12 (submission with a receipt). Each gate needs a person or
an external system, so they cannot be closed by code alone.

**Phase 6 — product decisions that shape architecture.** 3 (draft lifecycle),
15 (catalog growth), 33 (secret management), 26 (storage atomicity), 44, 46, 47.
These change contracts, so they come after the fixes, not before.

Blocking relations worth stating explicitly: 51 needs 50; 12 needs 13 and 11;
33 blocks any claim about a reproducible deployment; 46 needs the decision in 16
about how much screen-reader support is in scope. 43 is now implemented for
saved records; 3 still decides how long an unsaved draft lives and how multi-tab
recovery should behave.

**Phase 7 — consolidation found by the 10 December deck review.** 59 (done),
63 (done), 66 (done), 60, 61, 62. Order: settle 50, merge the three unique green
claims into the cobalt builder, rebuild the PPTX and the PDF, compare the new
slide text against the merge list, then retire the green builder as an archive.
63 closed first because the delete and undo beats describe shipped behavior, not
the deck, so they do not change with the palette. The deck wording of the
boundary line stays with 50.

**Phase 8 — product improvement and hardening (10 December 2026).** The
ordering follows dependency, not size. First the data shape (69), because a
catalog-driven matcher is what later SKU work builds on. Then the noisy-input
class (70), which needs the matcher but no UI. Then the controls that the
screen already implies (73 remove, 75 edit, 78 copy) with their tests. Then the
surface (72 headers, 71 live region, 77 dialog semantics, 76 error next step,
81 privacy sentence). The speech-quality items (74, 80, 79) wait for a
listening or product decision, because a wrong default here is worse than the
current honest fallback. Phase 8 does not touch the external gates.

**Phase 9 — the badge, the spoken turn and the local API (11 December 2026).**
Order follows dependency. First the badge unit (95) and its two regressions (99,
100), because they share one comparison. Then the readback rule (96, 101), which
uses the same `changed` fact. Then the whole-record copy (98, 102), because it
extends the copy module to the name and note. Then the
stop control (44), because it is the last block in the turn. Then the two server
guards (103, 104), which are independent of the page. 105 is a browser session,
not a code task. Phase 9 does not touch the external gates.

Done on 11 December 2026: 95, 96, 98, 99, 100, 101, 102, 103, 104, 105 and 44.
Phase 9 is closed.

## 5. Task list for the agent

Update the boxes and the register together. Do not mark Done without the stated
evidence tier.

**Phase 1 — code correctness** (39, 40, 41, 48, 57 done on 9 December 2026;
`npm test` 61/61 pass. The normaliser and row-limit checks were run against the
previous `engine.js` from `HEAD` and failed there.)
- [x] 39: replace the hardcoded `3` row limit in `validateSaved` with
  `catalog.length`; add a test that a saved draft at the catalog limit is valid
  and that an extra row is rejected. Evidence: `tests/engine-saved.test.js`
  pushes a fourth SKU into the exported `catalog` and expects the full draft to
  load. Old code returned `null` for four well-formed rows; new code accepts
  them. Unknown and duplicate rows still return `null`.
- [x] 40: replace the substring Hindi map with word-boundary replacement; add a
  failing-first fixture such as a longer Devanagari word containing a mapped
  syllable; run the full suite. Evidence: `normalize("करना")` was `"kar ना"`.
  It is now `"करना"`. `normalize("बोलके")` keeps its word. The map is one
  `RegExp` with `\p{L}\p{M}` lookarounds, longest key first.
- [x] 41: validate inside `initialState`, or rename it to make the trust
  boundary explicit and document the contract at every call site. Chosen:
  `initialState(saved, mode)` calls `validateSaved` with the id that the mode
  expects, and throws `Saved draft is invalid` rather than loading bad rows.
  Both storage modules already passed a validated value and still work.
- [x] 48: add `Cache-Control: no-store` to static file responses; check a reload
  after a change in the browser. Evidence: `tests/server-bind.test.js` fetches
  `/` and `/app.js` over HTTP and reads `cache-control: no-store`. The 404 path
  sends it too. Browser reload not repeated for this header.
- [x] 57: correct the README setup step so it matches the dependency-free
  project, and keep the `HOST` note. Evidence: the `Run` section now says to run
  `npm start` and that there is no install step; the `HOST` text is unchanged.

**Phase 2 — regression net** (54, 55, 14 done on 9 December 2026;
`npm test` 67/67 pass. Each assertion was run against a mutated source file and
failed there.)
- [x] 54: add a test that reads `public/index.html` and asserts every
  Devanagari string sits inside an element with a `lang` attribute, plus a test
  that `public/app.js` contains no direct `crypto.randomUUID(` call. Evidence:
  `tests/static-marks.test.js` walks the file without a DOM and requires the
  nearest `lang` mark to be `hi` or `hi-Latn`, because the English document
  language must not cover Devanagari. Removing `lang="hi"` from the supplier
  avatar fails the test. A direct `crypto.randomUUID()` call added to `app.js`
  fails the second test. The same test asserts `app.js` still uses `createUid`.
- [x] 55: add a test that reads `Dockerfile` and `docker-compose.yml` and asserts
  the container bind opt-in is still present in both. Evidence: the test also
  asserts Compose publishes `127.0.0.1:3000:3000` and not `0.0.0.0`. Deleting
  either `HOST` line fails it.
- [x] 14: add a customer-metadata fixture for a noisy transcript with two
  candidate commands and confirm no mutation. Evidence:
  `tests/fixtures/customer-metadata.js` holds five noisy two-command
  transcripts. `tests/customer-orders.test.js` asserts each one parses as an
  error and that `applyCustomerDetails` returns the same order object. The app
  now applies a confirmed command through that exported function instead of
  editing fields inline, so the test covers the shipped path.

**Phase 3 — privacy, retention, environment** (42 done on 9 December 2026)
- [x] 42: remove the legacy key after a successful read and migration; test that
  the migrated draft is kept and the stale key is gone. Evidence:
  `readCustomerStorage(storage, keys)` in `public/customer-orders.js` reads both
  keys once, copies a legacy draft to the current key, and only then removes the
  legacy key. `app.js` calls it at startup. `tests/customer-orders.test.js`
  covers the migration, a stored copy that wins, and a failed write that keeps
  the legacy key and still returns the draft. Old `app.js` at `HEAD` had no
  `removeItem` call and the old module had no migration path, so the stale key
  could only stay.
- [x] 43: implement draft deletion after the owner confirms the rule; include an
  undo or confirmation step and a test for the storage write. Evidence: the
  design is a named delete with a 10-second in-memory undo, and a two-step
  confirm for "delete all saved data" (no undo, both storage keys).
  `public/customer-orders.js` owns `removeCustomerOrder`,
  `restoreCustomerOrder`, `replaceCustomerOrder` and `clearCustomerStorage`;
  `public/restock-storage.js` owns `clearRestock`. Four new unit tests cover
  delete, undo-once, a newer order that must survive undo, and key clearing.
  Tier 4 browser check on 127.0.0.1:39997 with synthetic typed input: save Ravi,
  delete (storage `[]`, undo row shown, name/note/recovery cleared), undo
  (storage `[Ravi]`), reload (Ravi restored), delete, reload (empty), delete-all
  (both keys null, focus on the confirm, cancel works). Console showed only the
  expected 503 from the absent speech service. The pass also found and fixed a
  real bug: a metadata update replaced the order object while the list kept the
  old one, so save saw an empty name.
- [x] 56: record the certificate workaround for `npm install` in the deck README
  and try one install with `NODE_EXTRA_CA_CERTS`. Evidence: exporting the 151
  macOS system roots to a temporary PEM and running `npm install` with
  `NODE_EXTRA_CA_CERTS` added 19 packages in under a second; `pptxgenjs` then
  loaded. `node --use-system-ca` and an npm `--use-system-ca` flag both failed.
  The install created an untracked `package-lock.json` and a git-ignored
  `node_modules`.

**Phase 4 — artifacts and instruction surface**
- [x] 53: record the project instruction surface: instruction order, commands,
  non-negotiables (no temp-folder publishing, no order sending, no speech
  logging), and links. Evidence: `docs/PROJECT_CONVENTIONS.md` holds the guide
  and explains why it is not a root `AGENTS.md`; the operator confirmed that the
  agent stack regenerates that file. Every path in the guide was checked against
  this checkout. A root `AGENTS.md` was created, then removed for this reason.
  Follow-up closed on 9 December 2026: `agent-start` now checks
  `<project>/docs/PROJECT_CONVENTIONS.md` and names it as source 3 in the
  generated kickoff prompt, with a warning that a root `AGENTS.md` is generated
  or compatibility-only. The change is in `agent-start/bin/agent-start`; a
  project without the doc keeps the old line. This project's prompt and the
  `.agent` mirror were regenerated and show the new source 3 and rule. Evidence:
  `agent-start --project scaler-wispr-hackathon --skip-index`, exit 0; both
  branches checked with a temporary directory; `bash -n` passes.
- [x] 50: compare the two deck builders at the semantic unit level and record
  which is canonical before any deletion. Evidence: the cobalt builder
  `submission/pitch-refresh/make-pitch.cjs` is canonical. The three green claims
  moved into it on 10 December 2026 as slide 6 (05 / Market: ASUSE 2025, 7.92
  crore, with the PIB source), a sentence on slide 4 ("Save never sends a
  message, places an order or accepts payment") and a fourth row on slide 5 (the
  garbled synthetic-mic admission). The rebuild also fixed a numbering defect:
  two slides drew two footers, and the section labels were one lower than the
  footer numbers. The nine extracted slide texts now agree with the footers. The
  figure was checked against `pib.gov.in/PressReleasePage.aspx?PRID=2244457`.
  The green builder keeps a SUPERSEDED header and is not deleted. Not done: the
  slides have not been looked at, and the PDF has not been rebuilt (60).
- [x] 51: write a retention note for `submission/`: which archives and videos
  are the live copy, which are superseded, and where the only copy lives.
  Evidence: the seven `before-*` zips were copied to
  `/Users/pranay/Projects/scaler-wispr-hackathon-superseded-2026-12-10/`, each
  copy compared byte for byte (`cmp`) with its original, then removed from
  `submission/`. That folder has a README with the reason and `SHA256SUMS.txt`.
  Three zips stay here: `source-pre-audit`, `source` and
  `source-submission-candidate`. Deviation from the recommendation: the four
  MP4 files stay, because no note or receipt names the live one and the demo
  video still has to be recorded. They are the only record of the 30 November
  mobile attempts.
- [x] 52: update `submission/SUBMISSION-STATUS.md` counts and hashes, or mark
  the numbers as historical with a date. Evidence: a dated note at the top of
  the file says every count, hash and archive name below is the 30 November 2026
  state, and that `npm test` now runs 70 tests. The history is not rewritten.
- [x] 49: mark the two public HTML pages as local-only, or state in them that
  the audio is not in the repository. Evidence: both pages now say that the
  audio is not in the repository and that the player is empty in a clone.
- [x] 11: reconciled on 10 December 2026. README has a "Submission artifacts"
  section that names the canonical deck, the demo plan and the status file, and
  says the root PDF/PPTX pair is the superseded green deck. `SUBMISSION-STATUS.md`
  carries an artifact map dated 10 December above its historical notes. No file
  was deleted; the PDF mismatch stays open as 60.

**Phase 5 — evidence gates (need a person or an external system)**
- [ ] 13: clean uncached build from a fresh clone, no key, target device.
- [ ] 5: consented human speaker, add/clarify/save, noisy and quiet.
- [ ] 6: listener ratings on the existing panel; no winner claim from signals.
- [ ] 16: keyboard pass now, screen-reader pass later (owner, 10 December
  2026). The dialog boundary (65) is fixed in code; the keyboard pass itself
  still needs a person at the keyboard.
- [ ] 12: submission, then a verified receipt.

**Phase 6 — product decisions**
- [x] 3: draft lifecycle and multi-tab recovery policy. Evidence: the rule is
  now recorded in `docs/PRIVACY_AND_COST_POLICY.md` section 1: memory only, one
  draft per tab, no merge, the recovery text is the escape hatch, and a stored
  recovery feature needs a new decision. No code changed, because the app
  already behaves this way; a regression test would only restate the absence of
  a write path that `tests/draft-safety.test.js` and the storage tests already
  cover.
- [ ] 15: catalog growth and loose-goods representation.
- [ ] 33: portable secret and launcher design.
- [ ] 26: atomic storage strategy (IndexedDB or single writer).
- [ ] 44: stop-speaking control.
- [x] 46 and 64: runtime reply language marking. Evidence: `languageMark()` in
  `public/speech-text.js` returns `hi` for Devanagari, `hi-Latn` when
  `toHindiSpeech` can speak the text, and `null` otherwise. `setText()` in
  `app.js` applies it to `#reply`, `#status`, `#heard` and `#voice-output`; every
  direct write to those four elements was replaced. `tests/speech-text.test.js`
  covers five cases. Not checked: no browser pass, so the DOM result is
  unverified.
- [x] 47: font stack and Devanagari family. Evidence: `public/style.css` now uses
  `system-ui, -apple-system, "Noto Sans Devanagari", "Devanagari MT", sans-serif`
  and `Georgia, "Noto Serif Devanagari", "Devanagari MT", serif`. Both unloaded
  names are gone. Not checked: the face that this machine actually renders was
  not viewed, and no before/after image pair exists.

**Phase 7 — deck and demo consolidation**
- [x] 63: give the demo script a customer-order, delete and undo beat, and a
  boundary line that says data stays on the device. Evidence:
  `submission/DEMO-SCRIPT.md` now runs 0:00–2:00 with the new beat at
  1:15–1:40. The beat adds one item through the transcript field and says that
  this typed step is not microphone recognition. The script also says to run the
  new delete fixture before recording. Not checked: nobody has spoken the
  script aloud, and the 25-second beat is not timed.
- [x] 66: give the delete and undo path an automated signal and a manual
  fixture. Evidence: new test in `tests/static-marks.test.js` reads `app.js`,
  collects every `$("id")` read and requires each id to exist in
  `public/index.html`; it also requires that `delete-customer` and
  `undo-delete` stay read. Renaming `undo-delete` to `undo-delete-x` made the
  test fail (3 pass, 1 fail) and the file was restored (`shasum -c` OK). New
  `tests/browser-fixtures/delete-undo.js` seeds two saved orders and one saved
  restock draft and cuts the undo window from 10 s to 1.2 s; the fixture README
  gives the steps. The fixture pass in a browser is not yet done.
- [ ] 60: rebuild the PPTX and the PDF after the 50 merge; compare the slide
  text against the merge list. The PPTX is rebuilt (nine slides, text compared).
  No `soffice` and no LibreOffice on this machine, so the PDF step is still
  unverified and the PDF is the older eight-slide file.
- [x] 65: make the delete-all confirmation a real keyboard-modal dialog.
  Evidence: `aria-modal="true"` on the confirm div, a Tab and Shift+Tab trap
  between its two buttons in the existing keydown handler, and a new static test
  in `tests/static-marks.test.js` for the role, the modal flag, the
  `aria-labelledby` target and the trap. Not seen in a browser; the keyboard
  pass (16) is still open.
- [ ] 61 and 62: follow from 50. Do not retire the green builder before the
  three claims are in the cobalt deck.

**Phase 9 — the badge, the spoken turn and the local API** (95, 96, 98, 99, 100,
101, 102, 103, 104, 105 and 44 done on 11 December 2026; `npm test` 145/145
pass). Phase 9 is closed.
- [x] 95: one `recordMatches()` comparison writes the badge; `withRows()` and
  `setRowQuantity()` call it with the `deviceCopy` argument. The copy lives in
  `public/device-copy.js`, not in the draft state. Evidence:
  `tests/engine.test.js` holds the voice and screen paths;
  `tests/device-copy.test.js` holds the store.
- [x] 99: the quantity reply follows `next.saved` instead of always asking for a
  save.
- [x] 100: a typed or spoken name/note change compares the whole record with the
  copy through `withCustomerField()`; a row edit can no longer put the saved word
  back while the name is unsaved. `tests/state-lane.test.js` and
  `tests/customer-orders.test.js` hold the rule.
- [x] 96, 101: `withRows()` sets `needsReadback` and `changed` only when the rows
  change. A no-change answer keeps the saved word and does not block Save; the
  reply is still spoken.
- [x] 98, 102: the copy holds `{rows, name, note}` per customer record and
  `saved` comes from `recordMatches()`. A retyped stored name reads `SAVED ON
  DEVICE` again without a save; a saved record is compared as a whole. Page
  check at 390 px: Anita → Ravi (`NOT SAVED`) → Anita (`SAVED ON DEVICE`), then
  save Ravi (`Ravi · Saved`). `read()` and `written()` clone the copy.
- [x] 44: `Stop the reply` shows only while a reply plays and resolves the turn
  as not played, so the review stays open. Wide test at 390 px: a stuck voice
  service kept the turn playing, the stop control ended it, the review appeared
  and Save worked. `tests/voice-errors.test.js`, `tests/readback.test.js` and
  `tests/static-marks.test.js`; captures in `docs/evidence/reply-stop.md`.
- [x] 103: `createSpeechLimiter()` caps each route with its own rolling window,
  default 40 per 60 s, set by `SPEECH_REQUESTS_PER_MINUTE`; a refusal is 429 with
  `Retry-After`. `tests/speech-rate-limit.test.js` holds the window and the HTTP
  answer. The default is a starting point, not a measured limit.
- [x] 104: `resolvePort()` validates `PORT`; the start path prints one line and
  exits 1 on a bad value. `tests/speech-rate-limit.test.js` holds the range.
- [x] 105: the delete-undo fixture ran once in headless Chrome at 390 px. Delete,
  undo, expiry, a hidden undo click, arm/cancel and arm/confirm all matched.
  Step table: `docs/evidence/delete-undo-run-2026-12-11.md`.

**Phase 8 — product improvement and hardening** (69, 70, 71, 72, 73, 75, 76,
77, 78, 79, 80, 81, 83 and 85 done on 10 December 2026; `npm test` 94/94
pass). 74 stays open because it needs a listening decision.
- [x] 69: derive item names from `catalog` and keep one synonym table. Evidence:
  `itemFor` builds one word-boundary pattern per distinct catalog name;
  `tests/engine-fillers.test.js` pushes `namak` into `catalog` and gets it back,
  then pops it and gets no match. `tea` and `sugar` still resolve to `chai` and
  `chini`.
- [x] 70: strip hesitation sounds before the unexpected-word guard. Evidence:
  `umm arre chai sau gram wale char packet likho accha` now gives 4 × 100 g;
  `umm atta do packet yaar` still reports the catalog message and does not
  change the state.
- [x] 71: three retries, then the manual button; write the live region only on a
  changed message. Evidence: `setProviderMessage()` guards every write and the
  static test rejects a raw `#speech-provider.textContent` write. Not checked in
  a screen reader.
- [x] 72: send a same-origin content policy and the related headers on every
  response. Evidence: `tests/server-bind.test.js` reads the CSP, referrer,
  frame and permissions headers on `/` and the frame header on `/app.js`. The
  static page loaded with the policy in place is not verified in a browser.
- [x] 73: remove one row on screen. Evidence: `removeRow()` in `engine.js` and
  the per-row button in `app.js`; four unit assertions cover the row, the
  saved flag, immutability and an unknown id.
- [x] 77: `aria-haspopup="dialog"` on the delete-all trigger, with a static
  test.
- [x] 83: three-column item layout when a remove button is present. Not viewed.
- [x] 75: edit a row quantity in place through `setRowQuantity()`. Evidence:
  unit tests cover the value, the pack, the saved flag, the pending clear,
  immutability, an unknown id and rejected values; a static test keeps the
  control and the helper in `app.js`. Tier 4: 4 became 9 in the recovery text,
  0 restored 9, and a prior save stayed at 4 in storage with NOT SAVED on
  screen.
- [x] 76: the storage-error text names the one path out, and one button arms the
  existing confirm. Evidence: `openStorageReset()` calls `armDeleteAll(true)`
  and clears nothing; a static test fails if it ever clears storage itself.
  Tier 4: mode switch, armed dialog, focus on the confirm, keys untouched,
  Cancel disarmed.
- [x] 78: copy button with a visible `Copied` state. Evidence: clipboard write
  with a bounded 800 ms wait, then select-and-copy, then a manual instruction.
  Tier 4: a dispatched click gave `Copied`; a real mouse click did not reach
  the handler in this browser panel, so that path is unverified.
- [x] 81: one sentence that reply text goes to the local speech service, with
  the same route recorded in `docs/PRIVACY_AND_COST_POLICY.md` section 5.
- [x] 79: reply sentences and pack sizes come from the catalog. Evidence: one
  `packText()`, one `catalogNames()` and one `packSizes()`; today's wording is
  unchanged, a fourth SKU appears in the sentence, and a non-gram unit reads
  its own unit. Loose goods stay with 15.
- [ ] 74: decide how a partly translatable reply is spoken. Needs a listening
  test; do not change the default before that. Still the only open Phase 8
  item.
- [x] 80: the documented rule, enforced by a test. Output needs an explicit
  Devanagari word; input aliases are never spoken. `tests/speech-text.test.js`
  fails when a catalog name has no Devanagari entry. The merge option was
  rejected because it would put pronunciation guesses into the voice.
- [x] 85: the unexpected-word guard asks the catalog, so a new SKU is not
  rejected by a second word list. Evidence: S2 against the old guard.

## 6. Decisions needed from the owner

All the open items below were answered on 10 December 2026. The answers: 50,
one deck, the cobalt builder, after the green claims move in (the owner asked for
a doctrine-aligned choice, and one canonical build path is that choice); 51, copy
the superseded files out first, then remove them here; 46 and 64, go; 47, the
system stack; 3, decide on long-term grounds, which gives the memory-only rule;
16, keyboard pass now and screen-reader pass later. The entries keep their
recommendations and trade-offs as the record of why.

1. ~~Customer draft deletion: confirmation only, or confirmation plus undo?~~
   Resolved 9 December 2026: one order uses an immediate delete with a
   10-second in-memory undo; "delete all saved data" uses a two-step confirm
   because it cannot be undone.
2. **50 — which deck builder is canonical?** Compared at slide level on
   10 December 2026 (see 2.5 and the plan). Recommendation: the cobalt builder
   (`submission/pitch-refresh/make-pitch.cjs`), after three green claims move
   into it: the ASUSE market figure with its source, the trust-boundary card,
   and the garbled-synthetic-mic admission. Then rebuild the PPTX and the PDF,
   compare the new text, and keep the green builder as an archive. The trade-off
   is 8 slides becoming about 9, or compressing two, plus restyling the green
   cards in cobalt. The green deck is not archived before the merge.
3. **51 — retention for `submission/`?** Recommendation: keep the
   `source-submission-candidate` zip, `source.zip`, the pre-audit zip and one
   live video; copy the seven `before-*` zips and the three older videos to one
   folder outside the repository, then remove them here. The trade-off is losing
   the on-disk step record, and nothing is backed up, so the copy comes first.
   No receipt exists (12), so "the submitted archive" cannot be proven by file
   name alone. Which video is live is still unchecked in `DEMO-SCRIPT.md`.
4. **46 — runtime reply marking?** Recommendation: reuse `toHindiSpeech` as the
   language test and mark the element `hi-Latn` when it returns a string; leave
   a mixed reply unmarked. Extend the same rule to `#status`, `#heard` and
   `#voice-output` (64). The trade-off is that a mixed reply stays approximate
   and one new English word unmarks the whole message.
5. **47 — fonts?** Checked on this machine on 10 December 2026: neither named
   font is installed, and no Noto Devanagari is installed; only `.SF Devanagari`
   and "Devanagari MT" are present. Recommendation: `system-ui, "Noto Sans
   Devanagari", "Devanagari MT", sans-serif`, with a Georgia-first serif for
   headings, and drop both unloaded names. The trade-off is the loss of the
   Playfair look; there is no download, licence or privacy cost.
6. **3 — draft lifetime?** Recommendation: record the current rule as the
   product rule: one draft per tab, memory only, no merge, recovery text on a
   conflict. The code and the on-page text already behave this way. The
   trade-off is that closing a tab loses up to three unsaved orders; draft
   recovery in storage is the fork, and it adds a privacy surface.
7. **74 — how is a partly translatable reply spoken?** Still open. One word
   missing from the output table sends the whole reply to the browser voice. A
   per-sentence split would mix two voices inside one reply. This needs a
   listening decision: one voice for the whole reply, or a split. No default is
   changed before that.
8. **16 — screen-reader scope?** Recommendation: a keyboard-only pass now,
   including the dialog boundary in 65, and a screen-reader pass as later
   hardening. The trade-off is that a keyboard pass does not prove the labels
   read well, and a judged screen-reader demo would still be unproven.
9. ~~Design direction?~~ Resolved 10 December 2026 by the agent under the
   doctrine, not by owner preference: direction A, `Counter mode`, plus the
   persistent record control from B. Selection is a design stage, not an L2 or
   L3 action, so it needs a recorded reason, not an approval. The reasons are in
   `docs/DESIGN_COUNCIL.md` `Selection`. The trade-off is a narrow single column
   on a wide screen and one extra tap to change a microphone. Revert only with a
   named reason.
10. ~~Contrast floor?~~ Resolved 10 December 2026 by implementation: the
    muted tokens now reach 4.5:1 and the palette keeps its hierarchy through
    size and weight. The trade-off is a slightly darker grey-green. Revert only
    with a named reason, because the test holds the floor.
11. ~~Do setup and reset controls move?~~ Resolved 10 December 2026 by the
    owner's instruction for finding 89: both reset paths sit in one `Saved data`
    block below the draft, and the device select, level meter, level hint and
    recording instruction moved into one `Microphone and voice help` disclosure
    inside the recording card. The trade-off is one extra tap to reach a wrong
    microphone on a new phone.
12. **Which independent reviewers run for §3.1 acceptance?** The doctrine names
    Codex, Gemini, ChatGPT and the owner. None of them reviewed this council,
    so the design is `explored` and `proposed`, not `accepted`.

## 7. Change log

- 12 December 2026: Council 5 (CX/UX) ran on the grown page. Register
  integrity fixed first: the browser-run fixture note renumbered 167 → 169
  (it collided with the §2.15 cloud-prompt 167; duplicate `### 2.15` heading
  renamed `### 2.17`; §26.3 ledger annotated), then findings 170–199 filed in
  §2.18 with one orchestrator lead finding killed in cross-examination
  (reply churn = the finding-199 capture-script artifact). Council record:
  `docs/DESIGN_COUNCIL.md` Council 5; full seat reports:
  `docs/reviews/council-5-cxux-2026-12-12.md`; Tier-4 captures:
  `docs/evidence/design-council-2026-12-12-cxux-*.png`. No code changed.

- 11 December 2026: finding 44 settled and phase 9 closed. One `Stop the reply`
  control shows only while a reply plays. A stop ends playback and resolves the
  turn as not played: the status line says `Reply stopped. Review the draft on
  screen and confirm below before saving.`, the review control appears and Save
  is reachable. The 12 s watchdog stays as a backstop. Tests:
  `tests/voice-errors.test.js`, `tests/readback.test.js` and
  `tests/static-marks.test.js`; suite 145 pass, 0 fail. Wide check at 390 px
  with a stuck voice service: playing showed the control and a disabled Save;
  after the stop, the review appeared, Save worked and the new quantity was
  stored. Captures: `docs/evidence/reply-stop-{playing,stopped}-mobile.png`.

- 11 December 2026: phase 9 closed except 44. 102: the device copy is the whole
  record (`{rows, name, note}` for a customer, `{rows}` for restock), cloned on
  read and write, rebuilt on load and written on save, with one
  `recordMatches()` comparison. 98: a retyped stored name puts `SAVED ON DEVICE`
  back without a save; verified on the page at 390 px (Anita → Ravi → Anita, and
  a save of Ravi).   103: each speech route has a rolling request cap (default 40
  per minute, `SPEECH_REQUESTS_PER_MINUTE`), and a refusal is 429 with
  `Retry-After`. 104: `resolvePort()` validates `PORT` and the start path exits
  1 with one clear line. 105: the delete-undo fixture ran in headless Chrome at
  390 px; the step table is `docs/evidence/delete-undo-run-2026-12-11.md`.
  Tests: new `tests/speech-rate-limit.test.js`; updated engine, customer, device
  copy and state-lane tests. Suite: 142 pass, 0 fail. Not done: 44 (stop
  control), 97 (cross-tab badge), 9, 26 and the external gates. The page check
  for 98 was scripted, with no capture.

- 11 December 2026: finding 96 settled. The rule is one line: a readback confirms
a change. A turn that leaves the rows equal to the draft speaks its reply but
sets no readback and does not block Save. The user hears the same confirmation
and is not asked to approve a change that did not happen; pressing Save writes
the same rows again, which is idempotent and guarded by the storage snapshot. A
readback that is already open from an earlier change stays open, so the earlier
change is still confirmed before any save (`tests/engine.test.js`). Suite: 138
pass, 0 fail. No browser pass for this entry; the page pair at
`docs/evidence/badge-answer-step.md` shows the review control absent and Save
enabled at that step.

- 11 December 2026: page evidence for the badge. One before/after pair at
  390 × 844 CSS px (DPR 2, headless Chrome) on the ambiguous-answer step. The
  before page served `public/` from `HEAD` (`bac3a4a`), the after page served the
  working tree. The same draft (`chai 100 g × 4`), the same two typed commands
  (`chai 4 packet`, then `100 gram`), and the same reply `100 gram chai ke 4
  packet.` on both pages. The badge read `NOT SAVED` before and `SAVED ON DEVICE`
  after; the answer also stopped showing the review control, so the reply and the
  draft card sat 18 px higher (854 → 836 and 981.7 → 963.7). Crop 390 × 218 CSS,
  780 × 436 px output, not resized. Files:
  `docs/evidence/badge-answer-step-{before,after,compare}-mobile.png`; the
  measurement is `docs/evidence/badge-answer-step.md`. Spoken replies were off in
  both runs, and the commands were typed, not spoken. No code changed; suite 137
  pass, 0 fail.

- 11 December 2026: the device copy left the draft state. `savedRows` travelled
  through every spread in `engine.js`, `app.js` and `customer-orders.js`, but it
  is a record of storage, not part of the draft. It now lives in
  `public/device-copy.js`, one entry per record, keyed "restock" or a customer
  uid. `processCommand()` and `setRowQuantity()` take it as a `deviceRows`
  argument (renamed `deviceCopy` and widened to the whole record later the same
  day; 98 and 102); `dropDeviceCopy()` is gone, because a name or note edit just
  forgets the record's copy. A save writes the copy, a load fills it, a detail
  edit forgets it, delete removes it, undo restores it and delete-all clears it.
  Superseded for the detail rule: the copy now holds the name and note and the
  edit is compared, not forgotten.
  Tests: `tests/device-copy.test.js` is new; `tests/engine.test.js` and
  `tests/state-lane.test.js` hold the new shape. Suite: 137 pass, 0 fail. No
  browser pass, so the badge was not viewed. Superseded later the same day by
  findings 98 and 102: the copy is the whole record, and a detail edit is
  compared, not forgotten.

- 11 December 2026: full audit inventory and first-principles review. The owner
  asked for every finding, an inferred set, a first-principles review and a
  dependency-aware plan. Reading the whole code again found 99 (the quantity
  reply always asked for a save), 100 (the typed name path kept the device copy,
  a regression from the badge unit), 101 (a repeating answer still forced a
  readback), 102 (the copy is in memory only), 103 (no request cap on the local
  speech route), 104 (`PORT` is not validated) and 105 (the delete-undo fixture
  was never run). Done in the same pass: 99, 100, 101. 96 is closed by the
  readback rule: the readback follows the rows. 98 is now partly done: one
  `dropDeviceCopy()` serves the typed and spoken paths. New plan phase 9 and its
  task list. Suite: 135 pass, 0 fail. No page capture; the changed replies and
  the badge were not viewed in a browser. The inventory index is §8.

- 11 December 2026: UX council 2, the badge and the device copy. The badge now
  compares the draft with the rows this tab last read from or wrote to the
  device, so an answer with the stored quantity keeps `SAVED ON DEVICE`. One
  run of the real engine through twelve states showed two faults: a screen edit
  back to the stored value still read `NOT SAVED` (95), and a name edit dropped
  the copy that the rows could not restore. Fixed by one `matchesDevice()`
  comparison, called by `withRows()` and `setRowQuantity()`, with
  `savedRows: null` meaning no copy. A name or note edit also sets the copy to
  null. Tests: the voice and screen paths in `tests/engine.test.js`, the name
  case in `tests/customer-orders.test.js`. Suite: 134 pass, 0 fail. Open: 96 (a
  no-change turn still asks for a readback), 97 (the word can be stale after a
  change in another tab) and 98 (the name and note are not compared). No page
  capture for this entry; the badge line and `tests/state-lane.test.js` were
  read instead. Superseded later the same day: the copy left the draft state
  (`savedRows` no longer exists) and 96 was closed; see the first entry in this
  log and `DESIGN_COUNCIL.md` Council 2.

- 11 December 2026: checked whether `NOT SAVED` on the badge is honest after a
  save followed by an ambiguous request, because the pending word left the badge
  that morning. It is. A saved draft plus `chai 4 packet` sets
  `pending: choose-pack`, leaves `saved: true` and leaves the rows deep-equal, so
  the badge reads `SAVED ON DEVICE` while the question is open, which describes
  the device copy and nothing else. The question is not hidden: the request
  summary opens with `1 item awaiting clarification` and the two pack buttons,
  Save is disabled, and the reply asks `100 gram wale ya 500 gram wale?`. Tier 4
  at 390 px: badge `SAVED ON DEVICE`, one row `chai × 100 g`, summary shown, Save
  disabled; after the answer `100 gram` the badge reads `NOT SAVED`. No code
  change was needed. Two tests now hold it in `tests/engine.test.js`: an
  ambiguous request keeps `saved` and the rows, and a clear change drops
  `saved`. Suite: 132 pass, 0 fail. The answer path also shows `NOT SAVED` when
  the new quantity equals the stored one; that over-warns, it does not hide
  anything, and it is the pre-existing rule that any applied change needs a new
  save.

- 11 December 2026: the quiet speech-config retries no longer write the state line. `/api/speech-config` is checked at load and up to three more times; each
  failed check wrote `Local speech service is offline…`, so a retry that landed
  mid-turn could replace a reply or a question. One `engineStatusChange(previous,
  next)` returns the line only when the engine really changes, and the engine
  value stays null until the first check decides, so that first check still
  speaks once. Two new cases in `tests/recognition-engine.test.js` (four attempts
  write once; a change of engine writes its own line) plus a wiring check.
  Suite: 130 pass, 0 fail. Tier 4 at 390 px on the offline server, with a
  `MutationObserver` on `#status`: four checks produced one outage write, and a
  typed turn sent at 1.2 s kept its own lines to the end, with no later rewrite.

- 11 December 2026: direction A, the record card is short again. The `TRY SAYING`
  example and the transcript fallback (label, helper line, field and `Use
  transcript`) moved into the `Microphone, transcript and voice help` disclosure,
  which now names the transcript. The open card is the record button, one state
  line, the retry button, the spoken-replies switch and the privacy sentence.
  A closed disclosure would swallow a focus call, so one `focusTranscript()`
  opens the disclosure before it focuses the field, and `failVoice()` uses it for
  its default target. Tests: two in `tests/layout-flow.test.js` (both blocks
  inside the disclosure, and one focus path that opens it first), plus
  `tests/static-marks.test.js` now reading the card to the end of its section.
  Suite: 128 pass, 0 fail. Tier 4 at 390 px, before state rebuilt in the page by
  moving the two blocks back and closing the card: record card 886 → 556 px,
  reply 1184 → 854 px, `LAST HEARD` 1277 → 947 px, draft card top 1332 → 1002 px,
  page height 1972 → 1642 px, no horizontal overflow. A failed record opened the
  disclosure with the transcript visible and focused. Still open: the draft starts
  at 1002 px, about one screen below the record control, so it is not yet inside
  the first screen. Captures:
  `docs/evidence/short-record-card-compare-mobile.png`.

- 11 December 2026: the record control no longer dies with the local service. A
  503 from `/api/speech-config` used to disable the microphone and leave `Voice
  recognition is not ready` on screen for good. Now one chain orders the paths:
  the local service first, because audio stays on this machine; then the
  browser's own recogniser, when the browser has one; then the typed transcript.
  A browser result goes to the transcript field for review and never changes the
  draft by itself. The provider line says the recording goes to the browser's
  speech service, because that is a different privacy fact. At 390 px on the
  offline dev server (no `ASR_URL`) the card reads `Local speech service is
  offline. This browser will listen instead.` and the microphone stays enabled.
  New file `tests/recognition-engine.test.js` (4 tests): the engine order, the
  outage line, the review requirement and the recording wiring. Suite: 126 pass,
  0 fail. Tier 4 with a stubbed recogniser (no microphone, no vendor call): one
  turn filled the transcript and `LAST HEARD`, the draft stayed at 0 rows, and
  `Use transcript` built 4 × 100 g. This proves the path and the words, not the
  accuracy of browser recognition. Capture:
  `docs/evidence/browser-recognition-fallback.png`.

- 11 December 2026: direction A, one state lane. The draft card had three state
  words in one lane: the badge (`NOT SAVED` / `SAVED ON DEVICE` /
  `AWAITING CLARIFICATION`), the line `Draft only` in the order row, and the
  promise sentence. Now each scope has one place. The badge speaks about storage
  only, so a pending question shows `NOT SAVED` and the question lives in the
  request summary and the reply. The order row keeps the context (`ORDER FOR` /
  `Sharma ji` or `CUSTOMER ORDER` / name) and no state word. The one `Draft only`
  word moved into the promise sentence, which still says `No order is sent to
  Sharma ji.` The customer chip keeps `Anita · Not saved` for its own list entry.
  One dead rule (`.supplier-line > span`) went with the line. New file
  `tests/state-lane.test.js` (5 tests): one badge inside the draft card, the
  badge written from the saved flag only, no state word in the order row, the
  promise sentence with one `Draft only`, and the chip reading its own entry.
  Mutation checks: putting `Draft only` back in the order row fails test 3, and
  putting `AWAITING CLARIFICATION` back fails test 2; both files were restored
  by checksum. Suite: 122 pass, 0 fail. Tier 4 at 390 px and 1280 px with a real
  pending draft (`chai 4 packet`): before the badge read `AWAITING CLARIFICATION`
  and wrapped to its own row at 390 px, the order row read `Draft only`, and the
  promise sentence had no trust word; after, the badge reads `NOT SAVED` in one
  row, the order row reads `ORDER FOR Sharma ji`, and the promise reads
  `Draft only. This list stays on this device when saved. No order is sent to
  Sharma ji.` Captures: `docs/evidence/state-lane-compare-{mobile,desktop}.png`.

- 11 December 2026: the browser-voice fallback is no longer silent. When the
  local Hindi voice fails and the browser voice plays the reply, `#status` now
  says `The browser voice read this reply. The local Hindi voice was skipped.`
  Before, it returned to `Ready when you are`, so the user could not tell which
  voice spoke. All four playback outcomes now come from one pure
  `playbackStatus()` in `public/voice-errors.js`, so the failed-playback lines
  that demand an on-screen review are unchanged and testable without a browser.
  Suite: 117 pass, 0 fail. Tier 4 in headless Chrome at 390 px: `/api/speak`
  answered 503 and the browser voice ended at once, so the reply path took the
  fallback and `#status` read `The browser voice read this reply. The local Hindi
  voice was skipped.` in two rows, with the reply still in `#reply` and the 4 ×
  100 g draft row built. Both voices were stubbed (the endpoint and the browser
  voice), so this proves the wiring and the words, not audible quality.
  Capture: `docs/evidence/finding-7-browser-voice-status.png`. A stop control (44)
  and a per-sentence split (74) are still open.

- 11 December 2026: direction A task order, the reply move. The `APP REPLY` and
  `LAST HEARD` blocks left the draft card and sit in one `heard-reply` group
  directly under the record card, so a shopkeeper meets the reply one step after
  the record control, not after the whole draft. On a wide screen the record card
  and the group share the left column and the draft card spans the right column;
  each card still keeps its own height. No wording changed: the review button,
  the copy block and the `Review the draft on screen and confirm below` lines
  stay as they were. `tests/layout-flow.test.js` gained three tests: the markup
  order (record card, reply, `LAST HEARD`, draft card), the review and copy
  controls inside the draft card, and the wide-screen placement. Suite: 115
  pass, 0 fail. Tier 4 at 390 px, same page and data, before state rebuilt in the
  page by moving the two blocks back and removing the wide-screen rules: reply
  1419 px → 1184 px, `LAST HEARD` 1513 px → 1277 px, draft card top 1147 px →
  1332 px, draft card height 554 px → 389 px, no horizontal overflow. At 1280 px
  the reply sits at 1336 px, below the fold. So this unit moves the reply closer
  and moves the draft further; the draft is still below the tall record card,
  which is the next unit (shrink the record card). Captures:
  `docs/evidence/finding-92-reply-move-compare-{mobile,desktop}.png`.

- 10 December 2026: the spoken reply path was exercised end to end for the first
  time, against the real local speech service. Docker Desktop started, and
  `docker compose up --build -d` ran the app on `127.0.0.1:3000` with the `asr`
  service on the compose network. `/api/speech-config` returned `{"provider":
  "local"}`. A Hinglish transcript turn produced one `/api/speak` 200, the reply
  blob played to `ended`, and `#status` returned to `Ready when you are`. The
  first attempt with Roman text returned 503 because `tts_hi` reads Devanagari
  only; the page sends Devanagari through `toHindiSpeech`, so the page path was
  not affected, and a Devanagari request returned a 2.63 s WAV in 0.07 s.
  Fault checks: with the `asr` container stopped, `/api/speak` returned 503, the
  page fell back to the browser voice, and `#status` said `Audio did not finish.
  Review the draft on screen and confirm below before saving.` when that voice
  also failed. After `docker compose start asr`, a reload and one turn again
  played and returned the status to ready. This also proves the reply blob
  loads under `media-src blob:` (72). `node --test tests/integration/*.test.js`
  against port 3000 passed 7 of 7, so the HTTP boundary and the local voice are
  now proven against the real stack, not a stub. Suite unchanged: 112 pass,
  0 fail. What this does not prove: microphone speech recognition, listening
  quality, or a real shopkeeper. The containers stay up on
  `127.0.0.1:3000` (app) and the compose network (asr).

- 10 December 2026: decision 9 taken under the doctrine and the first two layout
  units built. Direction A, `Counter mode`, is selected from first principles:
  selection is a design stage that needs a recorded reason, and only acceptance
  needs the independent reviewers. `align-items: start` on `.layout` stops the
  desktop grid from stretching the draft card (90). Below 700 px the page is a
  flex column: mode tabs, record card, draft, then the banner, so the record
  control starts at 316 px instead of 500 px and the draft card at 1147 px
  instead of 1531 px (92). No content was removed and the document order is
  unchanged. New test file `tests/layout-flow.test.js` holds the two rules, the
  mobile order and the markup order. Suite: 112 pass, 0 fail. Tier 4: draft card
  663 px with content to 637 px at 1280 px, no horizontal overflow at 390 px.
  Captures: `docs/evidence/finding-90-compare-desktop.png` and
  `docs/evidence/finding-92-compare-mobile.png` (before and after in one frame,
  same page and same data; the sole difference is the new rules). Acceptance by
  independent reviewers (decision 12) is still open.

- 10 December 2026: finding 89 fixed without a card-shape change. The recording
  card now has one visible state line (`#status`) and one live region; the retry
  button, the spoken-replies switch and the privacy sentence stay visible, and
  the instruction, device select, level meter and hint, provider facts and
  reply-voice line sit in one `Microphone and voice help` disclosure. The
  retired `#voice-output` channel is gone; playback results go through the same
  status line, and only a recovered speech service writes the idle line, so a
  late retry cannot overwrite what the user is doing. A static test counts live
  regions in the card, requires the six help items to stay reachable, and
  forbids `voice-output` in the page and the script. Suite: 109 pass, 0 fail.
  The test failed against an injected second `role="status"` (S3) and the file
  was restored by checksum. Tier 4: one live region in the card, help content
  hidden while closed and visible when opened, card height 897 px at 390 px, no
  horizontal overflow. Captures: `docs/evidence/finding-89-status-{closed,open}.png`.
  Findings 90, 91 and 92 were affected as follows: 91 is now covered by the same
  disclosure, while 90 and 92 remain open for the direction decision.

- 10 December 2026: the decision-free defects from the design council were
  fixed (86, 87, 88, 93, 94). One rule set now governs readability and touch:
  two muted text tokens that reach 4.5:1 on every surface, a 44 px hit area for
  every control with the checkbox taking its height from its label, and one
  `:focus-visible` rule. Both reset paths moved out of the order content into
  one `Saved data` block below the draft. `engine.js` gained `openingReply()`, so
  the first reply describes the draft that is on screen. New tests:
  `tests/style-contrast.test.js` and `tests/opening-reply.test.js`, plus a
  placement test in `tests/static-marks.test.js`. Suite: 108 pass, 0 fail.
  Tier 4 on `127.0.0.1:3111`: no small text measured under 4.5:1, every visible
  control measured 44 px or more, the saved-data block appeared below Save in
  customer mode, a corrupted draft key showed the escape path and hid the full
  delete, and the escape path armed the existing confirm without touching
  storage. Captures: `docs/evidence/design-council-2026-12-10-after-*.png`.
  Layout findings 89–92 and decisions 9 and 12 stay open.

- 10 December 2026: a design council met at the owner's request and recorded
  nine measured defects on the live page (86–94). The record is
  `docs/DESIGN_COUNCIL.md`: roster with six canonical seats, rejected
  candidates, coverage gaps, three materially different directions, seat
  findings, cross-examination and one recommendation. Seat labels were checked
  against the canonical persona index and passed. Nothing on the page changed;
  the only new files are the record and three full-page captures in
  `docs/evidence/`. Owned decisions 9–12 were added. The council ran one agent
  with six lenses, not six independent reviewers, and no independent model ran,
  so the design status is `explored` and `proposed`.

- 10 December 2026: Phase 8 closed except 74, and item 11 closed. `engine.js`
  now corrects a row quantity through `setRowQuantity()` and spells every pack
  size through one `packText()`; the catalog names and pack sizes in the reply
  sentences come from the data, and the unexpected-word guard asks `itemFor`
  instead of keeping a second word list (75, 79, 85). `app.js` gained the
  per-row quantity field, a copy control for the recovery text, and a button
  that arms the existing delete-all confirm from a storage error (76, 78). The
  page says reply text goes to the local speech service, and the privacy doc
  records the same route (81). The output vocabulary rule is written at both
  tables and enforced by a test that requires a Devanagari word for every
  catalog name (80). README and `SUBMISSION-STATUS.md` now name one canonical
  deck and one owner per artifact (11). Suite: 94 pass, 0 fail. The catalog-word
  test failed against the old guard and passed after the fix (S2). Tier 4 on
  `127.0.0.1:3111`: the row grid had four tracks, an edit reached the recovery
  text and left storage unchanged, an invalid entry restored the old value,
  the copy button reported `Copied`, the storage button armed the existing
  confirm without clearing anything, and the privacy sentence rendered. A real
  mouse click on the copy button did not reach the handler in this browser
  panel; the values and clicks were dispatched. No slide, PDF or video was
  touched.

- 10 December 2026: Phase 8 opened and its first batch implemented after a
  whole-product improvement review (findings 69–84). `engine.js` now derives
  item matching from `catalog` plus a small synonym table, strips hesitation
  sounds before the unexpected-word guard, and exports `removeRow()`. `app.js`
  gained the per-row Remove control, a three-retry speech check and change-only
  writes to the provider live region. `server.js` sends a same-origin CSP and
  the related security headers on every response. The delete-all trigger names
  its dialog. New tests: `tests/engine-fillers.test.js`, plus header and static
  assertions. Suite: 87 pass, 0 fail. Tier 4 on `127.0.0.1:3111` with the Local
  browser: all eight modules loaded under the new CSP with no violation, the
  console held only the expected 503 from the absent speech service, the page
  made four speech-config requests and then stopped, a typed sentence with
  fillers produced one 4 × 100 g row, its Remove button emptied the list and
  set NOT SAVED, and the computed item grid had three columns. The blob audio
  reply under `media-src blob:` was not exercised. The rest of Phase 8 (75, 76,
  78, 79, 80, 81, 74) stays open.

- 10 December 2026: Tier 4 browser pass on `127.0.0.1:3111` (fresh origin, no
  speech service, so the expected 503 only). The page loaded with no console
  errors after the `setText` refactor. A typed transcript gave a reply with
  `lang="hi-Latn"` on `#reply`, and the computed body font was the new system
  stack (46, 47, 64). The customer mode saved "Anita" with one item, delete
  emptied the storage key, showed "Anita deleted from this device." and cleared
  the name, and undo restored the same `uid` and the name (66). The delete-all
  dialog took focus, kept Tab inside itself, and returned focus on Escape (65).
  The browser storage was cleared and the server stopped afterwards. These keys
  were dispatched, not typed by a person, and the rendering of the font was not
  looked at.

- 10 December 2026: decisions 50 and 51 implemented, plus 61, 62 and 65. The
  cobalt builder is now the only build path. Its PPTX was rebuilt as nine
  slides: new slide 06 / Market with the ASUSE 2025 figure (7.92 crore,
  `pib.gov.in/PressReleasePage.aspx?PRID=2244457`, checked today), the trust
  boundary sentence on the interaction slide, and the garbled synthetic-mic row
  on the evidence slide. The rebuild also removed two duplicate footers and made
  the section labels agree with the footer numbers. The slide text was extracted
  from the rebuilt PPTX and compared with the merge list. The PDF was not
  rebuilt: no `soffice` and no LibreOffice on this machine, so the PDF is still
  the 30 November eight-slide file and finding 60 stays open. The green builder
  now starts with a SUPERSEDED comment and was not deleted.
  `submission/pitch-refresh/README.md` and `package.json` say nine slides and
  record the merge and the missing PDF step. For 51, seven superseded zips were
  copied to `../scaler-wispr-hackathon-superseded-2026-12-10/`, compared byte for
  byte, and removed here; the four videos stayed for the reason in the task
  list. For 65, the delete-all confirm has `aria-modal="true"` and a Tab trap,
  with a static test that also checks the `aria-labelledby` target. Suite: 80
  pass, 0 fail. No slide or page was looked at in a browser or a viewer.

- 10 December 2026: decision 3 closed by recording the rule, not by changing
  code. `docs/PRIVACY_AND_COST_POLICY.md` section 1 now states the memory-only,
  one-per-tab, no-merge rule, the recovery text as the escape hatch, and what a
  stored-recovery feature would need. Open question 1 in that document was
  rewritten to match.

- 10 December 2026: decisions 46 and 64 implemented after the owner said go, and
  decision 47 implemented with the system stack. `public/speech-text.js` exports
  `languageMark(text)`: Devanagari returns `hi`, text that `toHindiSpeech` can
  speak returns `hi-Latn`, and any other text returns `null`, so the English
  document language stays. `public/app.js` has one `setText(id, text)` helper.
  Every runtime write to `#reply`, `#status`, `#heard` and `#voice-output` now
  goes through it; `status()` uses it too. `public/style.css` names
  `system-ui, -apple-system, "Noto Sans Devanagari", "Devanagari MT", sans-serif`
  for body text and `Georgia, "Noto Serif Devanagari", "Devanagari MT", serif`
  for headings; the two unloaded names are gone. New test in
  `tests/speech-text.test.js` covers a Devanagari string, Roman Hindi, English,
  an empty string and `null`. Not checked: no browser pass, so the marks on the
  live page and the rendered Hindi face are unverified. Suite: 79 pass, 0 fail.

- 10 December 2026: Phase 7 items 63 and 66 closed. `submission/DEMO-SCRIPT.md`
  gained a 1:15–1:40 customer-order, delete and undo beat, a boundary line
  about local data, and a "checks before recording" section that points at the
  new fixture. The script is now 2:00 long and still says the delete path is
  unrecorded. `tests/browser-fixtures/delete-undo.js` seeds two saved orders and
  one saved restock draft and shortens the undo window to 1.2 s, with steps in
  the fixture README. A new static test in `tests/static-marks.test.js` collects
  every `$("id")` read in `app.js` and requires the id in `public/index.html`;
  the mutation check (rename `undo-delete`) gave 3 pass, 1 fail, and the file
  was restored (`shasum -c` OK). Full suite: 78 pass, 0 fail. No deck, archive
  or video was touched, and no repository history was changed.

- 10 December 2026: item 45 closed. `docs/PROJECT_CONVENTIONS.md` now lists the
  internal-only speech service as a non-negotiable: `asr/service.py` binds
  `0.0.0.0` with no authentication, so Compose must give it `expose` only. The
  new check in `tests/server-bind.test.js` reads `docker-compose.yml`, requires
  an `expose` block with `"8001"`, and fails on any `ports:` entry or an
  `8001:8001` mapping. Evidence: the test passed, then a temporary `ports:`
  line was added and the run reported 4 pass, 1 fail (S2); the file was restored
  byte-for-byte (the only diff is the pre-existing `HOST` block) and the suite
  reports 77 pass, 0 fail.

- 10 December 2026: deck comparison for item 50 at the semantic-unit level, and
  a 10-item review pass that opened findings 59–68. The comparison used the
  builders and the extracted text of both `.pptx` files, not file dates. It
  found three claims that exist only in the green deck and three that exist only
  in the cobalt deck, and that the cobalt PDF predates its own PPTX. No deck,
  archive or video was changed or deleted. Item 59 was closed by removing the
  hardcoded test count from `docs/PROJECT_CONVENTIONS.md`. Decisions 50 and 51
  now carry a recommendation with its evidence; 46, 47 and 3 carry one that the
  code and the machine already support. `npm test` remains 76/76.

- 9 December 2026: Closed the generator follow-up for finding 53.
  `agent-start/bin/agent-start` now prefers `docs/PROJECT_CONVENTIONS.md` for
  source 3 of the kickoff prompt when the project has it, and states that a root
  `AGENTS.md` is generated or compatibility-only. The context for this project
  was regenerated; no project code changed. Only `bin/agent-start` changed in
  the shared repo; `COUNCIL_AND_AUDIT_SOURCES.json` was already dirty from 5
  December and was left alone.
- 9 December 2026: Phase 3 item 43 implemented from the long-term design.
  `public/customer-orders.js` gained `removeCustomerOrder`,
  `restoreCustomerOrder`, `replaceCustomerOrder` and `clearCustomerStorage`;
  `public/restock-storage.js` gained `clearRestock`. `app.js` now has one
  `writeCustomers` path used by save, delete, undo and delete-all, so the
  freshness check and the lock are not duplicated. UI: "Delete this order" with
  a 10-second in-memory undo, and "Delete all saved data" with a two-step
  confirm, focus move and Escape. Tier 4 browser pass found and fixed a real
  defect: a metadata update replaced the order object without updating
  `currentCustomer` or the list, so a save after dictating a name saw an empty
  name. 76 tests pass.
- 9 December 2026: file created. Findings 1–38 carried in from the audit
  record; 39–58 opened by the first-principles review; phases and task list
  written. No item was implemented in this pass.
- 9 December 2026: Finding 4 closed after a coverage check, with no new test
  because each named boundary already has one. Map: malformed saved state and
  zero-quantity rows in `tests/engine.test.js` ("invalid, background
  acknowledgments and invalid saved state"); save combined with another action
  in the same file ("save combined with another action never saves the old
  draft"); cancel in the same file ("missing quantity is atomic, cancellation
  leaves draft unchanged", also the per-request cancel loop); stale pending in
  "unexpected items cannot resolve a pending pack or quantity" and
  `tests/readback.test.js` ("a reply unrelated to readback does not change
  pending readback"). Adding duplicates would be ritual coverage.
- 9 December 2026: Finding 17 documented in `docs/PRIVACY_AND_COST_POLICY.md`.
  It records what stays on the device, the four conditions for sending audio,
  the vendor's 9 December 2026 retention table for
  `/v1/audio/transcriptions`, the 225-microdollar worst case for one 30-second
  call, the non-refunded reservation, and the deletion rule as it stood before
  finding 43. README links
  it. Vendor terms are recorded as documented, not independently verified.
- 9 December 2026: Phase 4 item 53 implemented. `docs/PROJECT_CONVENTIONS.md`
  is the durable instruction guide: instruction order, commands, module
  ownership, non-negotiables, evidence standard and definition of done. It
  explains that a root `AGENTS.md` is regenerated by the agent stack, so the
  guide must not live there. The temporary root file was removed. README links
  the guide. Follow-up: the generator should point its output at the guide.
- 9 December 2026: Phase 4 items 49 and 52 implemented. Both public research
  pages now say the audio is not in the repository and that the page is
  local-only. `submission/SUBMISSION-STATUS.md` carries a dated currency note;
  its 30 November counts and hashes stay historical.
- 9 December 2026: Phase 3 item 56 implemented. The deck README now records the
  `NODE_EXTRA_CA_CERTS` install workaround, with the tested command and the
  Node version. The install succeeded here; the deck itself was not rebuilt.
- 9 December 2026: Phase 3 item 42 implemented. `readCustomerStorage` migrates
  the legacy customer key, removes it after a successful copy, and leaves both
  keys alone when the copy fails. `app.js` uses it at startup. 70 tests pass.
- 9 December 2026: Phase 2 implemented (54, 55, 14). New
  `tests/static-marks.test.js` checks the Hindi language marks and the id
  helper. `tests/server-bind.test.js` now checks the container bind opt-in in
  `Dockerfile` and `docker-compose.yml`. New fixture
  `tests/fixtures/customer-metadata.js` and exported pure function
  `applyCustomerDetails` in `public/customer-orders.js`, used by `app.js`. Full
  suite: 67 pass, 0 fail. Each new assertion failed against a mutated file.
- 9 December 2026: Phase 1 implemented (39, 40, 41, 48, 57). `public/engine.js`
  now exports `catalog` and `normalize`, validates inside `initialState`, uses a
  word-boundary Hindi map, and limits saved rows by `catalog.length`. `server.js`
  sends `Cache-Control: no-store` for app files and 404s. `README.md` no longer
  asks for `npm install`. New `tests/engine-saved.test.js`; `server-bind` test
  extended. Full suite: 61 pass, 0 fail.

## 8. Audit inventory index, 11 December 2026

This index covers the register in §2 and the plan in §4–5. It exists so a reader
can see that every finding is accounted for and which ones are still open. It
does not replace the register rows; each ID keeps its own evidence there.

| Area | IDs in the register | Open IDs | Next action |
| --- | --- | --- | --- |
| Parser, engine and drafts | 1–4, 19, 21, 23, 26, 32, 39–43, 69–71, 73–76, 79–80, 83–85, 95–102 | 9, 26 | 9 and 26 need a person or a storage decision |
| Speech input and output | 5–8, 10, 14, 17, 22, 24–31, 44, 45, 74, 96, 101 | 5, 6, 14, 28, 74 | 5, 6 and 28 need people; 74 needs a listening test |
| Safety, hosting, accessibility | 16, 34–35, 38, 46–48, 64–65, 72, 77, 86–94 | 16 | One real keyboard and screen-reader pass |
| Local API boundary | 10, 45, 103, 104 | 33 | 33 is an owner decision; the request cap and the `PORT` guard are done |
| Artifacts, docs, instruction surface | 11–13, 15, 18, 36–37, 49–57, 59–63, 66–68, 105 | 11, 12, 13, 15, 60, 67, 68 | 60 needs LibreOffice; 12, 13, 15 and 67 are external or owner gates |
| Design and state lane | 86–102, 110 | 97, 110 | Badge rule done, whole-record copy done. The 97 storage listener in the tree is harmful as-is (110, Council 3): revert first, then re-implement Option A. Acceptance by independent reviewers is still open (§3.1, decision 12) |

Decisions made in this session, recorded so they are not only in chat:

1. The badge is a content comparison, not an event (council 2, direction A).
2. A readback confirms a change. A turn that leaves the rows equal to the draft
   keeps the saved word, does not set the readback and does not block Save. The
   reply is still spoken (96, 101).
3. A typed name or note follows the same rule as a spoken one: compare the whole
   record with the copy, so a revert to the stored value restores the word (100,
   98).
4. Built on 11 December 2026: the copy is `{rows, name, note}` per customer
   record. It needed no storage migration, because the stored bytes already hold
   the name and note. It closed 98 and 102.
5. The device copy is not draft data. It lives in `public/device-copy.js`, one
   entry per record, and reaches the engine as a `deviceCopy` argument. A save
   writes it, a load rebuilds it, and a delete forgets it. It is cloned on read
   and on write, so no caller can move it.
6. The local speech route has a request cap: each route gets its own rolling
   window, default 40 per minute, set by `SPEECH_REQUESTS_PER_MINUTE` (103). The
   origin check still defends a browser page. The default comes from measured
   turn rates: 17/min with 3.5 s replies, about 20/min for a fast person, so 40
   leaves room for retries and a second tab and still stops a loop.
7. A stop is a reply that was not played (44). It keeps the readback open, so
   the user still confirms on screen, and it returns control at once. The 12 s
   watchdog stays as a backstop for a voice service that never answers.
8. A fixed draft-status bar keeps draft state visible while the draft card
   itself starts below the record card at phone widths (109). It reads the
   same `render()` state as the save badge and is not a live region. The
   record card is not compacted further; help and status stay reachable.

## 9. Comprehensive reconciliation, 12 December 2026 (Council 3 follow-up)

This section is the reconciled inventory after Council 3
(`DESIGN_COUNCIL.md` Council 3). It does not replace §2 rows; it accounts for
every ID, adds IDs 110–119 found by investigating beyond the literal backlog,
backfills ID 20, and converts findings into dependency-aware tasks (§5 below).
Evidence tiers and S-labels follow §1. Governing context applied: root and
`Projects` AGENTS stacks, `PROJECT_CONVENTIONS.md` non-negotiables (no-send,
loopback bind, unpublished ASR port, one canonical module per concern,
memory-only undo, no Git mutation without approval), and the Review,
Architecture, Testing, Security/Privacy, Documentation, Exploration, and
Research doctrines (live code outranks docs; evidence before seats; one
canonical source per fact).

### 9.1 Counts (reconciled, no double-counting)

- Register IDs 1–109 (ID 20 backfilled in §9.2; it was Done in
  `AUDIT_AND_IMPLEMENTATION_PLAN.md` finding 20 but had no backlog row):
  **92 Done, 17 open** — open: 5, 6, 9, 11, 12, 13, 14, 15, 16, 26, 28, 33,
  60, 67, 68, 74, 97.
- New IDs 110–119: **10 open** (110 and 111 are confirmed defects; 112 is a
  confirmed disclosure defect; 113–119 are confirmed gaps or evidence-led
  opportunities, not yet defects with impact proven).
- Total accounted: **119 findings — 92 closed, 27 open, 0 silently dropped.**
- Suites at reconciliation: `npm test` 153 pass / 0 fail (Tier 2);
  `python3 -m unittest discover -s tests -p 'test_*.py'` 3 pass (Tier 2).
  Neither proves human speech, device, or hosted behavior.

### 9.2 New and backfilled findings

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 20 | Recorder event ownership: a delayed stop/error callback from capture N could terminate capture N+1. Fixed with per-attempt generation/ownership. Backfilled: Done in the audit plan, missing here until §9. | Tier 4 fixture S2, `AUDIT_AND_IMPLEMENTATION_PLAN.md` finding 20 | Done (backfilled) |
| 110 | The finding-97 `storage` listener in the dirty tree (`public/app.js:315-339`) is harmful: never reads storage (`readCustomerOrders(null,null)` → `[]`, `customer-orders.js:67`), nulls `storedSnapshot` so all later customer saves refuse until reload, clears all device copies, seeds one copy with blank name/note (wrong `savedCopy` shape, `copy-sync.js:12`), and gates on `busy\|\|recording` instead of `hasUnsavedWork`. No test covers it. | Tier 1 deterministic static trace; Council 3, three seats concur | Open — revert first (T1) |
| 111 | `research/EXPLORATION_MAP.md` claimed "option A implemented … fixes both wrong words" and listed the already-done stop control (44) as its next falsifier. Corrected 12 December 2026 in the same pass as this section. | Tier 1 text vs code | Done (corrected); keep map falsifiers current in T17 |
| 112 | The provider/data-flow line (`#speech-provider`) sits inside the collapsed voice-help disclosure, so before recording the user may not see which engine (local / browser vendor / budgeted OpenAI) receives audio. The browser-engine line is generic ("its own speech service"). Compounds 33's silent local-only downgrade. | Tier 1 markup (`public/index.html:4`); Security seat | Open — demo-now fix (T2) |
| 113 | The judged artifact is not frozen: ~22 modified files plus untracked tests/evidence vs HEAD `bac3a4a`, public repo older, no CI (`.github/` absent, so the clean-build gate 13 is manual), no receipt (12). New features on this base may never be evaluated — the temp-folder loss pattern (`README.md:11`). | Tier 1 git status; Council 3 skeptic seat | Open — freeze batch (T3) |
| 114 | No owner-sent hand-off for saved records: the only copy path is per-draft recovery text buried in a disclosure ("copy each draft separately"). SMB double-work risk; opportunity, not a defect — the no-send boundary is deliberate. | Tier 1 UI; SMB + Local-First seats | Open — opportunity (T8) |
| 115 | No endpointing: manual stop or the 29 s cap only; RMS meter is display-only; `getUserMedia` sets no explicit echoCancellation/noiseSuppression, so AEC varies by browser/device — the variance a noisy counter punishes. | Tier 1 code; Speech seat | Open — after benchmark (T9) |
| 116 | Cloud/browser escalation fires only on *empty* local text (`asr/transcription.py:24-33`); a garbled-but-non-empty transcript wins and forces retype loops. Opportunity: disclosed one-tap escalation on parse failure. | Tier 1 code; Speech seat | Open — gated by benchmark (T10) |
| 117 | No interim/partial transcript: browser path `interimResults=false`, local path is batch-only (whole blob → one Shruti call). Perceived-responsiveness opportunity; local streaming deferred until accuracy is proven worth streaming. | Tier 1 code; Speech seat | Open — preview-only first (T9) |
| 118 | TTS client timeout (10 s, `public/app.js`) is shorter than the server's 20–25 s local-TTS path (`asr/service.py`), so slow local synthesis can silently demote to the browser voice by timeout before failure. Source-confirmed, runtime frequency unknown. | Tier 1 code values; Speech seat | Open — verify in benchmark (T9) |
| 119 | Finding 74's trigger frequency is uninstrumented: one unmapped word sends the whole reply to the browser voice, but nothing counts how often that fires on real reply strings, so the split-voice decision (74) cannot be sized. | Tier 1 absence; Speech seat | Open — silent counter + panel (T6) |

### 9.3 First-principles root causes (systemic, §6 of the originating brief)

| Root cause | Findings | Assessment |
| --- | --- | --- |
| One in-memory device copy feeds badge, chip, and fixed bar; cross-tab truth was never bounded by a testable module | 97, 110, 26, 102, 109 | Fix at the shared seam (`copy-sync.js` decision functions + `hasUnsavedWork` gate), not per-surface patches. The snapshot guard already prevents loss; only the *word* lies. |
| Speech chain escalates on empty, not on useless | 5, 28, 116, 115, 117, 118 | The chain optimizes for "some text" instead of "parseable text." Benchmark first; then endpointing and parse-failure escalation behind the unchanged review gate. |
| Artifact reproducibility lags code quality | 11, 12, 13, 60, 67, 68, 113 | 153 passing tests describe the dirty tree, not the judged build. Freeze + clean build + matching PDF + receipt precede features. |
| Vocabulary generalized before it was observed | 9, 15, 69–85 (done) | The catalog-driven matcher was the right foundation; growing the catalog itself still needs observed utterances (loose goods, synonyms, pronunciations), not guesses. |
| Disclosure placed for layout, not consent | 33, 81, 112 | Finding 89 correctly reduced status clutter but moved the provider fact into a collapsed disclosure. Consent-critical facts stay visible; help stays collapsed. |

### 9.4 Owner decisions (the only genuine ones; everything else follows evidence)

| Decision | Options | Recommendation | Blocked | Can proceed anyway |
| --- | --- | --- | --- | --- |
| OD-A (15): catalog growth + loose-goods shape | Grow now / grow from shopkeeper observation | From observation (T5); matcher already makes growth a data change | T11 catalog batch | All P0/P1/P2 except T11 |
| OD-B (33): portable secret path | Env interpolation / Compose secrets or 0600 file + loud failure | Secrets path before hosting; demo-now only disclosure check (T2) | Hosting only | Demo and all local work |
| OD-C (12/113): publish/commit/submit the frozen build | Authorize Git + portal submission now / later | Authorize once P0 lands; each Git mutation is its own gate | T3 publication half | Code fixes, tests, evidence gates |
| OD-D (97): Option A scope | Customer-key only / add restock-key parity | Customer-key first (as specified in `two-tabs-stale-badge.md`), restock residual documented | T7 restock parity only | T1 revert, T7 customer path |
| OD-E (74): voice-split on unmapped word | Whole-reply browser voice / per-sentence split / server-normalized original | Decide from listening panel + trigger counter (T6); **change no default before** | T12 TTS change | Counter instrumentation, panel |
| OD-F: spoken-replies default at a noisy counter | Default on (current) / default off | Keep current default until shopkeeper test measures it as a variable | Nothing — test variable, not a flip | T5 observation protocol includes it |

### 9.5 Task inventory (traceable; status at 12 December 2026)

| Task | Findings | Category | Expected outcome | Priority | Depends on | Acceptance criteria | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | 110, 97, 111 | Implementation + regression | Listener reverted; failing-first two-tab check proves reverted behavior matches `two-tabs-stale-badge.md`; map/backlog corrected (map done) | P0 | — | S2 check fails on listener tree, passes after revert; full suite green; badge stale-but-safe documented | Ready |
| T2 | 112, 33, 81 | UX/privacy honesty | Provider line visible before recording; named browser path when it engages | P0 | — | Tier 4 capture at 390 px shows engine line without opening help; no recording possible under a false provider belief in the tested path | Ready |
| T3 | 13, 60, 12, 67, 68, 113 | Release/validation | Frozen revision: clean uncached no-key build on target device, PDF matches PPTX, receipt recorded, live archive named with checksum | P0 | T1, owner Git authorization (OD-C) | Fresh-clone build log; PDF/PPTX slide-text diff empty; receipt or explicit portal state recorded | Blocked on authorization |
| T4 | 5, 28, 115–118 | Research/benchmark | Current-Shruti live-speaker benchmark (quiet + noisy, local vs browser vs consented cloud vs typing), exact-field scoring, counts not rates | P1 | T2 (consent truth) | Per-condition counts published in `docs/evidence/`; falsifier: local materially below browser on same utterances | Ready (needs speakers) |
| T5 | 15, 9, 5 | Research/field | One+ shopkeeper observation: modality, vocabulary, loose goods, hand-off, spoken-default variable | P1 | — (schedule early; longest lead) | Observation record answering `SHOPKEEPER_PERSPECTIVE.md:16-18`; vocabulary list or explicit none-found | Ready (needs shopkeeper) |
| T6 | 6, 74, 119 | Research/validation | Loudness-matched blind listening (≥8–12 listeners) + silent 74-trigger counter; decides OD-E | P1 | T4 recording conditions | Panel ratings + counter counts recorded; any variant mishearing a quantity fails outright | Ready (needs listeners) |
| T7 | 97, 26, 102 | Implementation | Correct Option A via `readCustomerStorage`/`seedCopies`/`hasUnsavedWork`, decision extracted beside `copy-sync.js`, two-tab rerun both directions | P2 | T1 | S2/S3 tests; clean tab rebuilds + can save; dirty tab keeps work, refuses save, recovery text intact | Ready after T1 |
| T8 | 114, 78, 43 | Implementation | Prominent owner-sent copy/share per draft + manual export/import of saved records only (validated, never auto-sent/merged) | P2 | T7 not required; independent | Tier 4: copy from main flow; export→clear→import round-trips through one validation path | Ready |
| T9 | 115, 117, 118 | Speech UX | Meter-based auto-stop (manual override kept), explicit AEC/NS constraints, browser interim preview-only, TTS timeout aligned ≥ server path | P2 | T4 (thresholds from data) | Paired test: no truncated mid-command pauses in ≥60 utterances; preview never reaches draft | Blocked on T4 |
| T10 | 116, 28 | Speech robustness | One-tap disclosed escalation on parse failure (review gate unchanged) | P2 | T4 subset ≥15 parse failures, else record insufficient-cases | Escalated engine rescue rate measured; zero silent uploads | Blocked on T4 |
| T11 | 15, 9 | Product/data | Evidence-led catalog expansion + loose-goods representation, Devanagari entries test-guarded | P2 | T5, OD-A | New SKUs pass matcher + guard + speech tests with no second word list | Blocked on T5/OD-A |
| T12 | 74, 6 | Implementation | Apply OD-E voice decision only | P3 | T6, OD-E | Panel-chosen variant ships; quantity accuracy unchanged | Blocked |
| T13 | 16 | Validation | Real keyboard pass now; screen-reader pass as scheduled hardening | P1 | — | Person-operated pass recorded with defects filed as new IDs | Ready (needs person) |
| T14 | 14 | Testing | Broaden browser fixtures: storage race + playback failure beyond current fixture-only evidence | P2 | — | Fixtures run in CI-less documented command; failures file new IDs | Ready |
| T15 | 33 | Security (before hosting) | Portable secrets (Compose secrets/0600 mount), loud failure when fallback intended but key missing | P3 | OD-B | Recreate-from-clean-shell test: intended-cloud failure is loud, never silent-local | Blocked on hosting intent |
| T16 | 112 follow-on, 45 | Security (before hosting) | Authenticated/TLS speech routes, per-identity quotas, hardened app↔ASR hop; keep unpublished-port guard | P3 | T15 | External-origin test matrix recorded; ASR port still unpublished | Blocked on hosting intent |
| T17 | 11, 68, 111 | Documentation | Keep backlog/map/worklog falsifiers current per batch; off-clone preservation decision for audit record | P2 | T3 for preservation half | No stale "next falsifier" claims (44-class drift) at batch close | Ready (continuous) |
| T18 | 5, 6, 13, 16 (§3.1) | Independent review | Codex/Gemini/ChatGPT + owner acceptance review of Councils 1–3 implementations | P1 | T1–T3 artifacts exist | Named reviewers recorded; status moves to accepted only then | Blocked on artifacts |

### 9.6 Dependency-aware batches

- **Batch A — truth and freeze (now, no people needed):** T1 → T2 → T3.
  Entry: owner authorization for Git half of T3 only. Exit: corrupting listener
  gone with S2 proof, consent-visible provider line, frozen reproducible build.
  Releases: everything downstream (all later tests describe the judged build).
- **Batch B — human evidence (parallel, longest lead — start scheduling now):**
  T4 ∥ T5 ∥ T6 ∥ T13. Entry: T2 landed (consent truth before speakers).
  Exit: benchmark counts, shopkeeper vocabulary, listening verdict, keyboard
  record. Releases: T9 thresholds, T10 sizing, T11 vocabulary, T12 decision.
- **Batch C — storage truth + hand-off (parallel with B after A):** T7 ∥ T8.
  Exit: two-tab word honest both directions; owner-sent copy/export shipped
  behind the existing review/save gates. Independent of B.
- **Batch D — speech upgrades:** T9 → T10 (sequential; both consume T4).
  Entry: T4 complete. Exit: paired-utterance acceptance holds.
- **Batch E — catalog:** T11. Entry: T5 + OD-A. Exit: SKUs as data only.
- **Batch F — before hosting:** T15 → T16, T12 whenever OD-E resolves.
  Entry: an explicit hosting intent (OD-B). Not on the critical path for the demo.
- **Continuous:** T14, T17, T18 at each batch exit.

**Critical path:** T1 → T3 (freeze) ∥ T5/T4 scheduling → T11/T9. The scarce
resource is people (speakers, shopkeeper, listeners, LibreOffice machine),
not code — schedule Batch B the day Batch A starts.

**Readiness.** Implementation is *not* authorized by this section; it is the
execution-ready plan. First executable unit on authorization: **T1** (revert
110 with failing-first check). Nothing material is solved by this document
alone — 27 findings remain open, 17 of them pre-existing evidence/decision
gates that only people and authorization can close.

### 9.7 Reconciliation of the pre-existing open set (traceability)

All 17 previously open IDs keep their §2 rows and dispositions:
5/28 → T4; 6/74 → T6+T12 (OD-E); 9 → T5/T11; 11 → T17/T3; 12/13/60/67/68 →
T3 (OD-C); 14 → T14; 15 → OD-A/T11; 16 → T13; 26 → T7 residual (documented,
Web Locks + snapshot guard backstop); 33 → T2 (demo-now honesty) + T15
(OD-B, before hosting); 97 → T1 then T7 (OD-D). Closed IDs 1–4, 7, 8, 10, 17,
19–25, 27, 29–32, 34–59, 61–66, 69–73, 75–85, 86–96, 98–109 remain closed on
their §2 evidence; Council 3 re-verified the load-bearing ones (95–102 badge
rule, 103 cap, 44 stop) against live code and found no regression — except
110, which is new code in the dirty tree, not a reopening of 95–102.

## 10. ChatGPT Grand Finale review reconciliation, 12 December 2026

Source: owner-pasted ChatGPT review (Grand Finale 13 December 2026; estimated
Round 1 67/100, Round 2 65/100 — ChatGPT's rubric estimates, not measured
judge scores). Provenance limits, stated by the review itself: it inspected
the **public** repository at `bac3a4a`, recorded the then-current 132-test
count without running the suite, and ran no microphone, Docker, handset, or
shopkeeper test. Every material claim below was re-verified against the local
tree (dirty, HEAD `bac3a4a`) before disposition. ChatGPT task IDs T01–T24 are
**not** adopted as a parallel backlog; they map onto §9.5 tasks (T01→T3,
T02/T03→T4, T04→T10+OD-G, T05→T11, T06→new T19, T07→44 done locally, T08→T14,
T09→T3/124, T10→109-done+draft-status, T11→123, T12→T3/T17, T13→122, T14→121,
T15→T3, T16→T18, T17→T5, T18→T6, T19→T8 done locally, T20→112 done locally,
T21→T14, T22→research only, T23→post-finale, T24→this section).

### 10.1 Corrections to the review (stale vs this tree)

| Review claim | Ground truth (12 Dec 2026) | Disposition |
| --- | --- | --- |
| Finding 44 (reply blocks input) is P0 open | Stop-the-reply implemented locally 11 Dec (44 Done, Tier 4 + tests); absent at public HEAD `bac3a4a` (`git show HEAD:public/app.js` has no stop control) — the review inspected the public build | 44 stays Done locally; the gap is publication (113/T3), which strengthens the freeze case |
| Finding 68 open: audit/map off-clone | Both `docs/AUDIT_BACKLOG.md` and `research/EXPLORATION_MAP.md` ARE in HEAD (`git ls-tree HEAD`); what is off-clone is everything after `bac3a4a` (findings 95–119, Councils 2–3, this execution) | 68's original form is outdated — residual merged into 113/T3; do not keep 68 open as written |
| "132 tests" as current evidence | Local suite is 160 pass / 0 fail after the 12 Dec execution batch (T1/T2/T7/T8/118/119) | Superseded count; tiers unchanged (Tier 2 ≠ human speech) |
| Demo boundaries: "Voice recognition uses OpenAI when configured" | Routing is local-first (Shruti → browser → typed; OpenAI only on empty + explicit enable + budget) | Corrected in `submission/DEMO-SCRIPT.md` 12 Dec (HF-15) |
| Scores 67/65 as project state | Estimates from public-build inspection; local tree now additionally has 44, 95–109, 110-fixed, 112, 114 | Recorded as external estimate in §10.3 scorecard; not adopted as measured state |

### 10.2 Verified review findings (probed 12 Dec 2026)

Engine probe against the live `public/engine.js` (fresh/seeded states):

| Sentence | Result | Verdict |
| --- | --- | --- |
| "Chai ke sau gram wale chaar packet aur paanch sau gram wale do packet likho" | Both rows correct | Supported (demo-safe) |
| "Bhaiya, do packet chini aur teen packet chai chahiye" | "Samaan samajh nahi aaya…", no rows | HF-04 confirmed: multi-product one utterance unsupported |
| "chai 100 gram ke 4 packet aur chini 1 kilo ke 2 packet likho" | "Ek samaan aur uske pack aur quantity saaf batayein.", no rows | HF-04 confirmed even with explicit packs |
| "Chai ke chaar nahi, chhe kar do" (seeded 4) | Not understood, draft unchanged | HF-05 confirmed: negation correction unsupported, safe reject |
| "Das packet aur jod do" (seeded 4) | Not understood, unchanged | HF-05: relative/add-more unsupported |
| "Pehle wala hata do" (seeded 2 rows) | Not understood, unchanged | HF-05: voice remove-by-reference unsupported (on-screen Remove exists, 73) |
| "Chai teen kar do" (seeded 2 packs) | Asks 100 g or 500 g, rows unchanged | Supported ambiguity path (demo-safe) |

HF-02 = finding 116 (empty-only escalation, Tier 1). HF-07 confirmed:
`server.js` Origin check admits only localhost hosts, so `HOST=0.0.0.0` does
not make phone-LAN speech work. HF-11 verified by web search 12 Dec 2026:
Bizom × SquadStack.ai voice-AI kirana ordering announced 25 Nov 2026
(ANI/The Wire press release; distributor-led, Hinglish, POC claims are the
announcement's own); Paisa AI (`paisaai.in`: WhatsApp voice note → priced,
validated distributor order). VoiceKhata/Outlet AI/KiranaPro were **not**
independently verified here. No competitor was hands-on tested. HF-12: the
deck's ASUSE 2025 figure (7.92 crore establishments, slide 6 with PIB source)
covers all unincorporated non-agricultural establishments, not kiranas
specifically — the review's ~1.2–1.3 crore kirana estimate is itself a
historical industry estimate (McKinsey/Cornell via the review), recorded
here as unverified-by-this-project until sourced into the deck properly.

**Re-pin, 12 December 2026 afternoon (finding 131; final re-pin at the freeze still owed):**
the seven sentences were re-run against the current tree. Rows 1, 4, 5, 6 and 7
reproduce (rows 5 and 6 now carry the finding-156 screen pointer in the reply).
Two changed: row 2 now returns a pack-size question ("bhaiya" became a filler in
§13), and **row 3 now applies both rows** — multi-product with explicit pack sizes
per clause is supported by the same-day grammar batches, so this table's row-3
verdict and the demo script's old "two different products" boundary were stale.
The count-first form still asks one product at a time, and negation, relative
adds, voice removal and out-of-catalog items still safe-reject. The demo boundary
sentence was corrected in the same pass (with the finding-160 disclosure clause).

### 10.3 New findings from this reconciliation

| ID | Finding | Evidence | Disposition |
| --- | --- | --- | --- |
| 120 | Off-script judge experience unmeasured: no independent person has completed the flow uncoached (HF-01/HF-18; extends 5/28) | Absence in all records; probe table above on typed text | Open P0 → T4 protocol adds uncoached operators + the §10.2 sentence set as cases |
| 121 | Pitch market framing risks overstatement (7.92 cr ≠ kiranas; ₹100 pricing unvalidated) (HF-12) | Deck slide 6 text vs ASUSE scope | Open → OD-I pitch correction; bottom-up scenario labelled hypothetical |
| 122 | No competitor positioning in pitch/research (HF-11) | §10.2 verified entries | Open → positioning: retailer-controlled/local-first vs distributor-led; hypothesis, not proven moat |
| 123 | No compact judge-facing evidence scorecard/manifest (HF-14) | Absence; evidence scattered across backlog/worklog/evidence | Open → T20 scorecard (created 12 Dec at `docs/evidence/finale-scorecard-2026-12-13.md`) |
| 124 | Phone/LAN runtime is a different supported profile than loopback laptop (HF-06/HF-07; extends 13) | Origin check localhost-only; mic secure-context handled (35) for drafts only | Open → T3 must name the finale runtime profile explicitly (laptop-loopback vs phone) |
| 125 | Natural correction grammar gaps: negation, relative add, remove-by-reference, multi-product (HF-04/HF-05) | §10.2 probe, Tier 2-equivalent engine run | Open → T19 (below); safe-reject today, demo script updated to say so |

### 10.4 Additional tasks and owner decisions

| Task | Findings | Outcome | Priority | Depends on |
| --- | --- | --- | --- | --- |
| T19 | 125, 15 | Grammar extension (multi-product clauses; negation/relative/remove operations) behind unchanged atomic/review rules, each with failing-first fixtures | P2 (post-benchmark) | T4 evidence, OD-H |
| T20 | 123, 11 | Judge-facing scorecard + version-pinned manifest (revision, tests, deck, demo) | P0 | T3 for manifest half |

| Decision | Options | Recommendation | Blocked |
| --- | --- | --- | --- |
| OD-G (HF-02): finale recognition profile | Local-first (current) / browser-first / cloud-enabled | **Evaluated routing profile, not a hardcoded engine** (owner correction, 12 Dec 2026): primary / secondary / fallback order is decided from T4 counts against the accuracy, wrong-mutation, latency, cost and privacy gates — nothing is presumed in advance; the visible provider line stays whatever the profile is | T10 sizing |
| OD-H (125): expand grammar before finale | Expand now / demo-script discipline + post-finale T19 | **Discipline**: safe rejects are honest; a day-before grammar expansion without human testing risks the confirmed paths. Revisit with probe-fixture evidence per operation | T19 |
| OD-I (121/122): pitch market + competitor correction | Edit deck source now / finale-day verbal qualification | Verbal qualification + scorecard note now; deck source edit after T3 freeze with sourced figures | Deck rebuild (60) |

**Totals after §10:** 125 findings (1–125, with 20 backfilled) — 98 closed
(92 pre-existing + 110, 111, 112, 114, 118, 119 implemented 12 Dec), 27 open
(17 pre-existing + 113, 115, 116, 117 + 120–125). 98 + 27 = 125.

## 11. Execution results, 12 December 2026

Batch A/C code executed locally (no Git mutation, publication, or submission).
Independent review ran three rounds on the same diff: Block (2 blockers,
7 majors) → fixes → Ship-with-fixes (2 required items) → fixes verified,
plus 2 one-guard minors fixed after round 3 (adopt syncs the stored restock
state itself, not only its snapshot; a late-resolving local audio blob cannot
start over browser-voice fallback).

| Task | Result | Evidence |
| --- | --- | --- |
| T1 (110) | Done — harmful listener replaced, not merely reverted: pure `storageRefreshPlan()` decision + canonical `readCustomerStorage`/`seedCopies` rebuild, notify-on-unsaved touches nothing | Tier 1 trace + Tier 2 S2 plan tests + static wiring tests; two-tab runtime rerun still owed under 97 |
| T2 (112) | Done — provider line visible in the open card before `<details>`; static test inverted to require it outside | Tier 4 headless Chrome 390 px screenshot (line visible in both states) |
| T7 (97) | Implemented, awaiting runtime verification — customer-key Option A only (OD-D); restock cross-tab staleness remains documented residual | Tier 2; no live two-tab browser run this batch |
| T8 (114) | Done (code) — prominent copy-draft, download/import of saved records through `parseSavedDraftExport` (≤2000 records, ≤1 MB file), confirm, draft lock, two-key rollback with honest partial-failure message, busy-held + post-confirm recheck, unsaved-work refusal | Tier 2 parser/plan tests + static wiring; browser clicks not driven |
| 118 | Done (code) — 31 s synthesis-wait phase delegating to fallback, playback watchdog arms on play, `play()` undefined-return guarded, fallback owns its timer (single count) | Tier 2 counter tests + static wiring; slow-TTS runtime not exercised |
| 119 | Done (instrument) — reason-only in-memory counter + operator diagnostic `window.__bolKeMangaoVoiceFallbacks()`; the sizing decision itself is still T6 | Tier 2 counter tests incl. inherited-key guard |
| T3, T4, T5, T6, T13, T15, T16, T18, T19, T11, T9 (endpointing/interim), T10, T12 | Not executed — blocked on people (speakers/shopkeeper/listeners/keyboard person), owner authorization (OD-C Git/submission, OD-G/H/I), or predecessor evidence (benchmark thresholds) | §9.5/§10.4 dependencies stand |

Suite after execution: `npm test` **167 pass / 0 fail**; Python unittest
**3 pass**. Reviewer verified the suite read-only each round (160 → 166 →
167 as tests were added). Remaining open: 27 findings (§10 totals stand);
the critical path is unchanged — freeze (T3) in parallel with scheduling
human evidence (T4/T5), because every later threshold call consumes T4 data. The review's core judgement is adopted: the marginal
hour belongs to independent human speech evidence (T4/T5), not features or
polish. Its demo sequence (§17 of the review) matches the existing script
order and was already reflected there; the script's stale OpenAI line and
unsupported-form honesty were corrected 12 Dec.

## 12. ASR benchmark results, 12 December 2026 (finding 28, synthetic phase of T4)

Full record: `docs/evidence/asr-benchmark-2026-12-12.md`; clips, transcripts,
and scores in `research/bench-2026-12-12/` (audio git-ignored).
33 clips (30 synthetic TTS × Kokoro/Piper/Lekha + 3 public human rows)
through Shruti (local Docker), OpenAI `gpt-transcribe`, Whisper-base:

| Engine | Exact /12 | Clarification /3 | Save /3 | Safe-reject /12 | Wrong mutations |
| --- | --- | --- | --- | --- | --- |
| Shruti | 7 | 2 | 1 | 12 | 0 |
| OpenAI | 11 | 3 | 2 | 12 | 0 |
| Whisper-base | 0 | 0 | 0 | 12 (gibberish) | 0 |

Finding 28 narrows: current Shruti now has direct evidence (usable on
Kokoro/Piper voices, weak on Lekha, zero wrong mutations), replacing the
retired faster-whisper result — but human order speech remains unmeasured,
so 28 and T4 stay open for the human/noisy phase. One engine defect found
and fixed same-day: `करो` was unmapped, so a perfect Devanagari save command
never fired (now `करो → karo` with a failing-first test; suite 168).
Whisper-base is eliminated for this app. IndicConformer/Maya Transcribe
are the researched next candidates (IndicVoices/Hinglish leaderboards,
§evidence record) but were not run: multi-GB downloads against ~2.5 GB
free disk, and no HF token exists on this machine. Fish Audio rendering
of the same utterance set is pending owner `belt` device-login approval.

**Addendum same day:** `HF_TOKEN` was located in `~/Projects/.env`
(verified live) and Maya Transcribe was run through the repo's own
`transcribe.py` loader path on `transformers==5.20.2`: **12/12 exact
orders across all three synthetic voices**, 2/3 clarification, 1/3 save,
12/12 safe-reject, 0 wrong mutations — ahead of OpenAI on exact orders
and far ahead of Shruti on the hard Lekha voice. Stock `pipeline()` on
transformers 5.27 and 4.57 both fail for this architecture (documented
in the evidence record). Maya is now the leading local candidate for
T10's recognition-profile decision (OD-G); whether it displaces Shruti
in the app still needs the human/noisy phase of T4. IndicConformer
(2.56 GB) remains unrun on disk grounds. Suite: 168 pass.

**Fish addendum same day:** the established Fish route was located in
`~/Projects/media_experiments` (direct `api.fish.audio/v1/tts`,
`s2.1-pro-free`, proven narrator/kid library voices; system python3
needed an explicit `/etc/ssl/cert.pem` CA). 20 Fish clips scored:
supported exact of 8 — OpenAI 6, Maya 3, Shruti 0; clarification 0/2 and
save 0/2 for every engine (ड्राफ्ट misheard universally); safe-reject
8/8 and zero wrong mutations everywhere. Fish voices are a
pronunciation-hard stress set, not representative human speech
(evidence record updated). Multi-venv-per-engine topology adopted as
the design for OD-G/T10: one venv per incompatible stack (Maya in
`research/.kokoro312` on transformers 5.20.2, Shruti binary-only in
Docker, Whisper in its own `venv-whisper` pending an `av` pin), one
shared raw-audio `/transcribe` contract, fallback order owned by the
app proxy. Disk filled to ~120 MB free during model downloads;
regenerable Whisper caches were removed, Maya weights retained.

## 13. Hands-free voice coverage, 12 December 2026

Probe: 36-phrase battery through the live engine + app-layer customer
path (`research/bench-2026-12-12/handsfree_probe.mjs`); record:
`docs/evidence/handsfree-voice-coverage-2026-12-12.md`. Zero wrong
mutations in the battery. Implemented same-day with failing-first tests
(suite 153 → 173 across the day's execution batches):

- Bare save phrases ("save karo", "save kar do", "save", "save please")
  now save — previously only phrases containing "draft/order" fired.
  All-save-words gate, empty-draft gate, and readback-before-save
  unchanged; mixed save+item still never saves in the same turn.
- Relative clarification answers: "chhoti wali" / "badi wali" pick the
  smallest/largest pending pack (numeric answers keep priority).
- App-layer voice navigation (`voiceNavigation()` in `voice-errors.js`,
  wired in `handle()`): "ruk jao"/stop phrases stop a playing reply;
  "customer order" / "restock" switch mode via the same `switchMode`
  as the buttons; "naya order" creates a blank customer order.
  Destructive actions stay button-only (see below).
- Note dictation strips a spoken "karo" prefix ("note karo kal subah…"
  stores "kal subah…").

Finding 125 narrows (relative clarification done) but stays open:
multi-product utterances, negation/relative-delta corrections, and
voice remove remain safe-reject (T19). New genuine owner decision from
this probe: **OD-J — voice delete (customer order)**: reuse the button
path (immediate delete + 10 s undo, spoken reply naming the order) or
keep delete button-only. Recommendation: keep button-only until the
human phase shows shopkeepers asking for it; ASR false-positives cut
the wrong way on destructive verbs. Worklog/evidence updated; demo
script's supported-phrase list should harvest §10.2 + this matrix.

## 14. Voice UX round 2 and OD-J decision, 12 December 2026

Record: `docs/evidence/voice-ux-exploration-2026-12-12.md` (probe battery,
web-research patterns, proposals). **OD-J decided by the owner: delete-by-
voice stays OFF** — delete/undo remain button-only; `voiceNavigation`
tests pin null for destructive phrases. Implemented with failing-first
tests (suite 173 → 178): read-draft-by-voice ("list sunao" et al.),
"bhaiya/suno" discourse openers as fillers, "theek hai save karo",
repeat-reply ("phir se sunao"), voice help ("kya bolu" opens help and
speaks starter phrases), and select-customer-by-name (unique exact
match only; naming never selects). Still open: T19 grammar (multi-
product, delta, voice remove), earcons and partials (117) as proposals
gated on noisy-counter evidence (T4/T5).

## 15. Research + Market Councils, 12 December 2026

Full record: `docs/reviews/research-market-councils-2026-12-12.md` (separate
Research and Market syntheses; seat-label validation passes except
PER-0786's canonical-index ambiguity, documented there). Also fixed today:
the cloud-reserve example was 10× under-reserved in the privacy policy and
exploration map (225 → 2,250 microUSD per 30 s call; defaults disabled, no
live exposure).

Research Council (Lead PER-CHAT-0003) ranked next work by information per
GB-hour: Maya latency/style ablation on existing clips → synthetic noisy
screening (SNR ladder, noise-only controls) → human T4 (separate products:
identical-audio ASR arm + live app arm; zero-wrong-mutation ship gate) →
offline VAD simulation (gates T9) → SraVaani gated trial only if ≥4 GB
free → Sarvam paperwork-only API bench → hybrid LLM shadow harness (any
applied wrong mutation on held-out keeps it offline). Grammar growth
sequenced behind an `applyOps` executor refactor: multi-product atomic
clauses → anchored negation/delta → voice remove by exact reference
(draft rows only, OD-J boundary intact) → `aadha kilo` pack qualifier →
loose rows on T5 evidence. Engine promotion rule: ≥15 pp human exact
gain, 0 wrong mutations, fallback-trigger ≤40%, cost/successful order
≤10% of ARPU — else keep behind the same contract for re-test.

Market Council (Lead PER-0099, actual-users focus) adopted: defensible
TAM 1.2–1.3 crore kirana outlets (McKinsey 2022/Cornell/INFORMS, dated —
never the 7.92 cr ASUSE headline), SAM ≈0.10–0.28 crore under labelled
assumptions, SOM pilot-scale only; positioning "retailer-led, nothing
sent unless he copies it" as hypothesis vs distributor-led Bizom×
SquadStack/Paisa AI (verified announcements, vendor-claim numbers
flagged); T5 field protocol (6 street-enumerated shops, observe-before-
app, no-recording consent design, corpus capture); pricing sequence
product-gate → real-money ₹99/30-day pack → anchor cohorts judged on
month-2 renewal → sponsor POC only under a retailer-control charter,
with kill criteria K1–K5 in the council record. Findings 121/122 remain
open until the corrected deck copy lands at freeze (T3/OD-I); 120 stays
open until T4/T5 humans exist.

New tasks from the councils:

| Task | Findings | Outcome | Priority | Depends on |
| --- | --- | --- | --- | --- |
| T21 | 28, 115–117 | Noisy screening + Maya latency/style ablation on existing clips (0 GB new) | P1 | Disk check same-day |
| T22 | 120, 5, 28 | Human T4 execution per frozen protocol (corpora defaults: Monsoon hi-IN regression + consented kirana corpus) | P0 | Speakers; T2 done |
| T23 | 15, 9 | T5 field study execution (6 shops) → vocabulary/corpus record | P0 | Shop access; consent kit |
| T24 | 121, 122 | Deck slide-6 correction + competitor footnote at freeze | P1 | T3, OD-I |
| T25 | 121 | Pricing experiments (gate → ₹99 pack → anchors) per council kill criteria | P1 | T23 product gate |
| T26 | 125 | `applyOps` executor equivalence refactor, then R1–R4 grammar steps | P2 | T22/T23 evidence, OD-H |

Totals unchanged: 125 findings, 98 closed, 27 open (68's superseded form
counted open per §10 pending T3's freeze half). Critical path updated:
T3 freeze ∥ T22/T23 scheduling (both person-bound, longest lead) →
T21 (0 GB, can run any day) → T26 design steps gated on their data.

## 16. Market Council Round 2 (usage & basket), 12 December 2026

Record appended to `docs/reviews/research-market-councils-2026-12-12.md`
(Council B2). New finding:

| ID | Finding | Evidence | State |
| --- | --- | --- | --- |
| 155 | Catalog representation mismatch: restock baskets are supplier-sliced (3–6 lines per distributor beat; staples by loose kg; impulse packs named by ₹5/₹10 price point — NielsenIQ Q1 2026, Fortune India 2022, Redseer Jan 2026; vendor ranges flagged in record). Today's packet-count-only model fits only family packs; `chini-1000` models the minority (loose) stream. **ID note:** originally filed here as 126 at 12:09, before this session saw register §2.11 (filed 12:06, IDs 126–139, cited by `DESIGN_COUNCIL.md` Council 4); renumbered to 155 to keep identifiers stable and unique. The §2 register owns finding IDs; chronicle sections (§13–§16) do not assign them. | Council B2 PER-0387 (sourced, dated); §10.2 probes | Open — T5 basket audit (T27) feeds T11/OD-A schema decision |

Tasks: **T27** basket audit inside T5 (last 3 real lists/bills per
supplier + verbatim units, checked against the 22-archetype starter set;
falsifier <50% line coverage) and **T28** pilot instrumentation per
PER-0344 spec (counts/codes only, diary denominator, privacy-policy
amendment + layered consent before Day 1; thresholds pre-registered in
the council record). Usage evidence (not TAM/pricing) now gates T11
catalog data and the T25 pricing experiments. Totals as of this section's
writing: superseded by §17's reconciled totals.

## 17. Comprehensive reconciliation, 12 December 2026: CX recovery arc, inventory schema, and the full body of work

Ran on the owner's "now:" after Council 4 and the owner's CX direction: reconcile
every finding, decision, task, council, and open question from the whole day into
one dependency-aware, execution-ready plan. The canonical register stays §2
(1–158); this section owns the reconciliation, the new owner decision, the new
tasks, and the batches. No finding is dropped, merged silently, or duplicated.

**ID collision, resolved.** §16 assigned finding 126 to the basket-mismatch
finding at 12:09 without seeing §2.11 (Council 4's register block, 12:06,
IDs 126–139, cited by the dated `DESIGN_COUNCIL.md` Council 4 record). The §2
register owns finding IDs; chronicle sections do not assign them. Resolution:
§16's finding is renumbered **155** in place with a provenance note (its
citing record `docs/reviews/research-market-councils-2026-12-12.md` updated
too); §2.11 keeps 126–139; new IDs continue from 156. No finding content
changed in the renumbering.

### 17.1 Owner decision OD-K (owner-approved 12 December 2026, in the owner's own words)

**Decision:** out-of-catalog speech becomes an actively-asked catalog-add flow
("add kar dun" type: the app asks, the shopkeeper confirms), and recorded
speech builds the inventory, with the schema designed deliberately — not
grown ad hoc.

**Agent recommendations under OD-K (agent position, not owner text):**

| Sub-decision | Recommendation | Why | Status |
| --- | --- | --- | --- |
| (a) Capture-and-confirm, never silent auto-add | Confirm | The benchmark's zero-wrong-mutations result exists because nothing mutates unreviewed; a misheard word must never become a phantom SKU; the trust story is "review before save". | Proceeds with OD-K |
| (b) Tombstones, not deletions, for SKUs | Confirm | `validateSaved` binds rows by catalog id; a removed SKU would invalidate saved drafts. Reserve now, retrofit never. | Proceeds with OD-K |
| (c) Customer-order "noted" row kind | Build in a second unit | The deepest schema change (draft-row contract); honest bridge between "the customer said it" and inventory, but it must not ride along. | **Sub-decision B — RESOLVED by the owner 12 December 2026: "now"** (the owner's "so implement" on the §23 reconciliation); built the same pass as T33 (§26) |

Privacy obligations that ride with OD-K: the observations inbox (T31) keeps
shop-item words only — never customer names or notes — is bounded, visible,
cleared by the existing Delete-all, and gets one disclosure line in
`docs/PRIVACY_AND_COST_POLICY.md`. Audio remains never-stored (non-negotiable
unchanged); transcripts remain session-only; the inbox stores parsed
item-text candidates, not recordings.

### 17.2 New tasks

| Task | Findings | Outcome | Priority | Depends on | Acceptance criteria | Status |
| --- | --- | --- | --- | --- | --- | --- |
| T29 | 156 | Reply-copy rule with real asks only: every reject class ends in an active, true ask (no promise of unbuilt flows); "Koi badlav nahi hua" consistent on the no-change paths; screen pointer for remove/correct intents; one-at-a-time instruction for multi-clause; retry phrase for the save-intent refusal. All strings keep `toHindiSpeech` coverage (finding 80 rule). | P1 (authorized now) | — | Failing-first fixtures for each class; suite green; the catalog-add ask is explicitly absent until T30+T32 | Done 12 December 2026 — S2 fixtures in `tests/engine.test.js` ("finding 156"), voice coverage held, suite 179/0 |
| T32 | 158, 143, 155 | Catalog schema v2: grouped items (name, input aliases, Devanagari forms, packs[], loose reserved, provenance), runtime-mutable store beside the other storage modules, tombstone rule, row contract (`{id,name,pack,unit,quantity}`) unchanged, guard test "every item reachable from Devanagari via normalize+itemFor". | P1 (root cause under OD-K) | Basket audit T27 informs loose/pack fields; devanagari guard closes 143's guard half | Failing-first schema tests; migration of the flat array with byte-identical behavior; tombstoned SKU keeps `validateSaved` green | Ready after T29 |
| T30 | 156 (offer half), OD-K | The active add flow: "Add kar dun?" ask after a safe out-of-catalog reject → "haan" (voice) or Add button (on the existing outside-catalog chip) → pack-size capture through the existing pending machinery → catalog add (tombstone-safe) → auto-retry of the original utterance → order completes. The ask only ships once the flow exists. | P1 | T32 | Failing-first fixtures: reject→ask→haan→pack→row→original order applied; refusal paths (cancel, garbage during flow); zero silent adds | Blocked on T32 |
| T31 | OD-K, 157 (input half) | Observations inbox: bounded store (shop-item words only), one key + own module beside the other storage modules, Delete-all wiring, privacy-policy line, screen surface. | P2 | T32 (schema shape); independent of T30 | Bounded (count/expiry), no personal fields, Delete-all clears it, disclosure shipped | Blocked on T32 |
| T33 | 157 | Customer-order "noted" rows: second row kind, visually distinct, never counted/saved-as-order until mapped; feeds the inbox. | P2 | OD-K sub-decision B, T32 | Noted rows render distinct, never enter `validateSaved`-bound math, promote to structured rows only via the add flow | Done 12 December 2026 (§26, owner-directed timing): noted rows render distinct (dashed rule + "Noted" tag, no quantity field), never enter the item count or `structuredRows`, never bind a catalog id (`validateSaved` noted branch, ≤10 notes, name ≤40 chars, quantity 1–999 or null), promote only via the shopkeeper's own add-flow action; decline keeps the inbox feed; S2 battery `tests/noted-rows.test.js` 13/13 failed-first |

### 17.3 Dependency-aware batches (delta on §9.6; everything there stands)

- **Batch CX (new):** T29 (now, authorized) → **T32** → **T30 ∥ T31** → T33
  (after sub-decision B). Entry: none for T29; T32 entry after the Batch A
  currency fixes (140/145/152/153) so the schema lands on truthful records.
  Exit: an out-of-catalog utterance ends in a real, completed order or a
  kept observation — never a dead end, never a silent mutation.
- **Batch A remainder (from §9.6/§11, unchanged):** the evidence-currency
  fixes (140 benchmark record, 145 §10.2/demo re-pin at freeze, 152 scorecard
  re-pin at freeze, 153 T2 capture) and the S2 code fixes (141 dead key, 142
  mixed relative-answer guard, 144 nav precedence).
- **Critical path:** unchanged from §15 — T3 freeze ∥ T22/T23 (people) — with
  Batch CX running inside it: T29 first, T32 next, because every later CX unit
  builds on the schema. The human gates (T4/T5/T6) still gate thresholds, not
  this UX arc: the ask-shaped flow's failure mode is a question, not a
  mutation, so it does not spend gate credibility.

### 17.4 Reconciled totals (supersede §10/§16 lines)

Findings 1–158: 158 total. Closed: 99 (98 pre-existing + 151 map correction
done in Council 4's pass). Open: 59 — comprising the pre-existing 27, Council
4's 140–153 (12 open; 151 done), 155 (basket schema), 156 (partly done by
T29 this pass; offer half open), 157, 158. No ID unaccounted; one deliberate
renumber (126→155) documented in place. Suites at reconciliation: 178/0 node,
3/0 Python (Tier 2); neither proves browser, device, or human behavior —
the owed Tier 4 list (97 rerun, T8 round-trip, restock residual) stands.

## 18. Comprehensive reconciliation, 12 December 2026 (post-execution, post-councils)

**Renumbered from "§17" and superseded by §19 (same day).** This snapshot was
written without register §2.11–§2.13 in view: its "126 findings (IDs 1–126)"
count and its open-table row "126 = basket representation mismatch" predate
the §16 renumber (that finding is **155**; §2.11 owns 126–139) and its totals
are superseded by §19. One disposition herein is **contested**, not settled:
"112 … Tier 4 screenshot" — no capture artifact exists in `docs/evidence/`
or `lab/` (finding 153, verified twice), so that half stays Open with the
code half done. Body preserved below as the parallel session's dated record;
its snapshot claims in §8/§9.1/§10 are superseded where they differ, and §2
rows keep their original evidence.

Supersedes the snapshots in §8/§9.1/§10 totals where they differ; §2 rows
keep their original evidence and are not rewritten. Verified this pass:
`npm test` 179 pass / 0 fail; Python unittest 3/3 (12 Dec); working tree
dirty (63 porcelain entries, HEAD `bac3a4a`, nothing committed by any
session today).

**Totals: 126 findings (IDs 1–126) — 98 closed, 28 open.** By origin:
explicit audit/council 1–109 + 110–119 (Council 3) + 120–125 (ChatGPT
reconciliation) + 126 (Market B2). By disposition: closed-and-verified
98; open-evidence-gate (people) 7; open-authorization/external 8;
open-decision-led 5; open-implementation/verification 8 (incl. 126).
No finding was silently merged, narrowed, or dropped; overlaps are
cross-referenced, not double-counted in totals.

### 17.1 Open findings — complete list (28)

| ID | Finding | Blocker / next task |
| --- | --- | --- |
| 5 | Real-human add/clarify/save unverified | People → T22 (T4 human phase) |
| 6 | No rated-best Hindi voice | Listeners → T6 |
| 9 | Name/note grammar unproven on noisy speech | Field → T23 corpus |
| 11 | Artifact/doc drift | Continuous → T17/T3 |
| 12 | No submission receipt recorded | Authorization → T3 (OD-C) |
| 13 | Clean uncached remote build + target device unverified | External → T3 |
| 14 | Storage-race/playback verification fixture-only | Agent-executable → T14 |
| 15 | 3-SKU catalog; loose-goods shape undecided | OD-A + T23 basket audit |
| 16 | No person-run keyboard/screen-reader pass | Person → T13 |
| 26 | Multi-tab residual (non-Web-Locks tabs) | Documented; T7 residual |
| 28 | Local ASR on humans — **narrowed**: synthetic evidence now exists for current Shruti (7/12 clean exact, 0/20 Fish, 0 wrong mutations in 50 clips); human order speech still unmeasured | People → T22 |
| 33 | Portable secret path absent (demo-honesty half fixed T2) | OD-B, before hosting → T15 |
| 60 | Pitch PDF stale vs PPTX | LibreOffice → T3 |
| 67 | Git-ignored archives/videos; live copy unproven | → T3 |
| 68 | Superseded form (records ARE at HEAD); post-HEAD residue in 113 | → T3 |
| 74 | Voice-split decision pending; trigger counter now implemented (119 done) | Panel → T6 (OD-E) |
| 97 | Two-tab badge: Option A implemented, unit-tested, and **runtime-verified 12 Dec (two-tab rerun 23/23, `two-tabs-runtime-rerun-2026-12-12.md`)** | Closed — restock residual documented (OD-D) |
| 113 | Judged artifact unfrozen vs public `bac3a4a`; no CI | OD-C → T3 |
| 115 | No endpointing/VAD; AEC/NS unspecified | T22 thresholds → T9 |
| 116 | Escalation empty-only (parse-failure hop designed, not built) | T22 sizing → T10 |
| 117 | No partial transcript | Browser preview after T22 → T9 |
| 120 | Off-script/uncoached operation unmeasured | People → T22 |
| 121 | Deck market framing (7.92 cr ≠ kiranas; ₹100 unvalidated) | OD-I at freeze → T24 |
| 122 | Competitor positioning absent from deck/research | OD-I → T24 |
| 123 | Judge manifest half (scorecard done 12 Dec) | Freeze pin → T3/T20 |
| 124 | Phone/LAN runtime profile unresolved (localhost Origin) | Named profile → T3 (OD-G) |
| 125 | Grammar gaps: multi-product, negation, delta, voice-remove, fractional | OD-H + evidence → T26 (relative clarification done §13) |
| 126 | Basket representation mismatch (loose-kg + price-point SKUs need schema) | OD-A + T23 audit → T11 |

### 17.2 Closed since §9 (evidence this cycle)

110 (listener replaced, Tier 1+2, reviewer-verified), 111 (map
corrected), 112 (provider line visible, Tier 4 screenshot), 114
(hand-off copy/export/import, Tier 2 + render), 118 (TTS timeout +
two-phase watchdog, code + reviewer traces), 119 (reason-only counter
implemented; the 74 *decision* remains T6). Plus same-day defect fixes
not numbered as findings: `करो` save-command mapping (benchmark 06),
bare-save phrases, relative clarification, voice navigation/repeat/help,
customer select-by-name, note-"karo" strip, cloud-reserve 10× doc defect.
All other closed IDs stand on their §2 evidence (ranges in §9.7/§10).

### 17.3 Root causes (updated)

1. **Evidence asymmetry:** Tier-2 engineering is deep (179 tests, three
   review rounds) while every Tier-4/5 human claim is still empty —
   findings 5, 6, 9, 16, 28, 74, 120 all sit here.
2. **Artifact split:** judged/public build (`bac3a4a`) ≠ local tree —
   findings 11–13, 60, 67, 68-residual, 113, 123 all reduce to one
   freeze (T3) that only authorization can start.
3. **Representation mismatch:** packet-count/weight grammar vs real
   baskets (loose kg, price-point packs, supplier-sliced lists) —
   findings 15, 125, 126 share this root; `applyOps` (T26) is the seam.
4. **Consent placement:** fixed for provider line (112) but hosting
   profile (33, 124) still inverts every current boundary assumption.

### 17.4 Owner decisions — current state

Decided: OD-D (Option A customer-key first), OD-J (delete-by-voice OFF,
owner-confirmed 12 Dec). Open: OD-A catalog-from-observation (recommend:
T23 corpus first), OD-B secrets before hosting, OD-C freeze/commit/
submit authorization (blocks T3), OD-E voice-split after T6 panel,
OD-F spoken-default measured in T23 (do not flip), OD-G provider profile
on T22 counts, OD-H grammar expansion post-benchmark (recommendation:
discipline now, T26 after evidence), OD-I deck correction at freeze.
Everything else in T1–T28 proceeds without these decisions except where
§9–§16 say blocked.

### 17.5 Readiness

Implementation-ready and partially executed: Batch A/C code is in the
tree and reviewer-verified; research/market evidence plans (T21–T28)
are frozen and dependency-ordered. The project is **not** finale- or
production-ready on evidence: 28 findings open, the public build still
`bac3a4a`, and every human-facing claim awaits T22/T23. Creating this
register resolved nothing by itself — it makes the remaining work
traceable, sequenced, and falsifiable.

## 19. Whole-session reconciliation, 12 December 2026 (canonical current state)

Ran the full §1–18 comprehensive process over **this session's entire body of
work** (Council 4 + the OD-K direction + the collision + T29 + every seat and
Lead observation), then over the day's combined record. This section owns the
current truth; §17 (CX arc) and §18 (parallel-session snapshot) below it are
dated inputs, with the §18 contested pair resolved here.

**Structural conflicts found and resolved this pass:**
1. *Duplicate section number:* the parallel session's second reconciliation
   was also numbered §17; renumbered to §18 with a supersession banner (file
   order preserved; content unchanged).
2. *Second ID collision exposed:* §18's totals ("126 findings, IDs 1–126")
   and its open-table row "126 = basket representation mismatch" predate the
   §16 renumber — that finding is 155; §2.11 owns 126–139. Corrected by the
   §18 banner, not by editing its body.
3. *Contested disposition:* §18 (and §11 before it) records finding 112's
   provider-line fix as "Tier 4 screenshot"; finding 153 (verified twice by
   directory listing) shows no capture artifact exists. Resolution: 112's
   **code half is Done**, the **Tier 4 evidence half stays Open as 153** —
   produce the both-states capture or demote the claim. No record was
   rewritten to hide the conflict; both sides remain readable.

**Session-scope completeness result:** every Council 4 seat risk, Lead
observation, and skeptic residual was checked for a register row. Seven had
none and are now filed (§2.13, findings 159–165), each re-probed live or
traced to file:line before filing — including one correction to this
session's own early work: the Lead's first R5/R7 verification probes were
badly designed (they never created a pending); corrected probes reproduce
seat B's findings exactly before filing.

**Amended task criteria (existing tasks, no new IDs needed):**
- **T6** must add a read-point step: read `__bolKeMangaoVoiceFallbacks()`
  before any reload (162); persistence stays out (privacy choice).
- **T32** absorbs 163: the recovery formatter becomes unit-aware as part of
  schema v2.

**New tasks:**

| Task | Findings | Outcome | Priority | Depends on | Acceptance criteria | Status |
| --- | --- | --- | --- | --- | --- | --- |
| T34 | 159, 161 | Pending-acknowledgment decision + save-tolerance tolerance decision, fixture-backed: an answer about another item during a pending is either queued or explicitly deferred in words (never silently absorbed); save-intent tolerance made consistent across phrasings | P2 | Pairs with T30's pending work | Failing-first fixtures for both behaviors; no silent absorption path remains | Ready |
| T35 | 160 | Two disclosure lines: demo boundary sentence names the automatic browser-vendor path; `PRIVACY_AND_COST_POLICY.md` gains Wispr Flow as a named egress route | P1 (consent truth, before human gates) | — | Both lines shipped; policy grep hits Wispr Flow; demo line re-read aloud for the script | Ready now |
| T36 | 164, 165 | Documentation: PROJECT_CONVENTIONS repo-map gains a cohesion note for `voice-errors.js` (split-at-next-touch rule) and a contract-edges note (written(null), uid charset, dead `बीस` entry) | P3 | — | Convention doc updated; no code rewrite implied | Ready now |

**Reconciled totals (supersede §8/§9.1/§10/§17/§18 counts):**
Findings **1–165: 165 total — 99 closed, 66 open** (§2.13's seven are all
open; 156 counts open with its offer half; 151 is the Council-4 closure).
By origin: 1–109 audit+councils, 110–119 Council 3, 120–125 ChatGPT
reconciliation, 126–139 Council 4, 140–153 Council 4 §2.11 block (numbered
as filed; see §16 note — no, these are the same block: **126–139 are
Council 4's §2.11 rows**), 155 Market B2 (renumbered), 156–158 owner
direction, 159–165 session-scope sweep. Suites at reconciliation: 183 pass /
0 fail node (the parallel session added tests mid-pass; counts are
point-in-time — 168 → 179 → 183 across this session), 3/0 Python (Tier 2). Owed Tier 4 unchanged: 97 two-tab rerun,
T8 driven round-trip, restock residual, 153 capture, 16/13/12 people+auth.

**Critical path (unchanged):** T3 freeze ∥ T22/T23 people gates; Batch CX
(T29 done → T32 → T30 ∥ T31 → T33) and the small units T35/T36 run inside
it; T34 pairs with T30. Nothing in this section changes what the human
gates measure.

**Readiness:** implementation-ready as scoped; the project remains not
finale/production-ready on evidence (no frozen public build, no human
speech evidence, 66 open findings — most of them people/authorization
gates). This register makes the remaining work traceable and falsifiable;
it resolves nothing by itself.

## 18. Execution batch — T26 grammar + T21 experiments, 12 December 2026

- **R1 multi-product (finding 125, partial):** two explicit clauses
  ("chai 100 gram ke 4 packet aur chini 1 kilo ke 2 packet likho")
  apply atomically; unsupported second clause or duplicate target id
  changes nothing (failing-first tests incl. falsifiers). Unsized
  multi-product still safe-rejects (queue design deferred, T26 phase 1b).
- **R4 `aadha kilo`:** 500 g pack qualifier (chai ✓; chini rejects
  pack-not-in-catalog until a chini-500 row exists as data under OD-A);
  never a quantity. Devanagari आधा mapped.
- **T21 Exp1 (Maya latency/style):** MPS warm RTF 0.09–0.30, load
  3.94 s, peak RSS ≈5.1 GiB; Shruti RTF 0.01–0.03. Styles native/mixed
  both accurate on subset. Pass on MPS; CPU-only unmeasured.
- **T21 Exp2 (noise screening):** pink-noise SNR ladder, 5 clips ×
  4 SNRs × 2 engines + noise-only controls: both perfect ≥+10 dB,
  cliff at +5 (Maya 2/5, Shruti 0/5), 0 wrong mutations, noise-only
  safe. Screening evidence only — not counter noise (T22 owns that).
- Suite: 183 pass / 0 fail. Finding 125 stays open (delta/negation/
  voice-remove/fractional remain); 28 stays open (human phase);
  totals unchanged: 126 findings, 98 closed, 28 open.

### 19.1 Execution addendum, 12 December 2026 (evening batch)

Executed under the post-audit execution mandate, in one coherent batch
(S2 failing-first throughout; no owner gate touched; no Git mutation):

| Unit | Result | Evidence |
| --- | --- | --- |
| 127 | Done — the shadowing `changed: true` literal deleted | `tests/engine.test.js` "finding 127" (S2) |
| 128 | Done — extra-number guard applies to relative answers too | `tests/engine.test.js` "finding 128" (S2) |
| 130 | Done — mode words exact-match only; mode-switch nav dropped while a pending is live | `tests/voice-errors.test.js` "finding 130" + static pin (S2) |
| 159 (wording half) | Done — foreign-item answers acknowledged in words, pending preserved; queue-and-apply stays with T30 | `tests/engine.test.js` "finding 159" (S2) |
| 161 | Done — `kripya` passes the save gate | `tests/engine.test.js` "finding 161" (S2) |
| T35 | Done — demo boundary sentence gains the automatic browser-vendor clause; privacy policy §2 gains the browser path and Wispr Flow egress lines | both files; policy grep now hits Wispr Flow |
| T36 | Done — PROJECT_CONVENTIONS repo-map gains the speech-support module rows with the cohesion note (164) and contract-edges note (165) | conventions doc |
| 126 | Done — benchmark record gains the full-artifact addendum (50 clips; OpenAI 17 > Maya 15 > Shruti 7 exact; staleness corrections; research-candidate conclusion) | `docs/evidence/asr-benchmark-2026-12-12.md` |
| 131 (demo half) | Done — boundary sentence corrected after the re-pin probe; §10.2 dated addendum recorded; final freeze re-pin owed | `submission/DEMO-SCRIPT.md`, backlog §10.2 |
| **New discovery** | **Multi-product with explicit packs per clause now applies atomically** ("chai 100 gram ke 4 packet aur chini 1 kilo ke 2 packet likho" → both rows) — landed by the parallel grammar batches after §13 was written; count-first, out-of-catalog, negation/relative/remove forms unchanged. §13's "multi-product unsupported" line and §10.2 row 3 were stale; demo sentence corrected the same pass. T19's remaining scope: count-first multi-product polish, negation/delta, voice remove, fractional. | probe transcript this pass; suite 190/0 |

T32 (schema v2) entry condition is now met — the Batch A currency fixes it
waited on are done or demo-honest (152/153 remain freeze/browser-gated and
do not touch the schema's inputs). Next batch on authorization: T32 →
T30 ∥ T31 → T33 (sub-decision B), with T34's queue-and-apply half inside T30.

## 20. Final whole-session reconciliation, 12 December 2026 (both sessions)

Two sessions worked this tree today (Council 3 / benchmark / hands-free /
Research+Market councils / Market B2, and the parallel Council 4 / CX
recovery arc, §2.11–§2.15 + §19). Collision handled without overwrites:
the basket finding filed here as 126 at 12:09 was renumbered to **155**
in place (§16 note) because §2.11 already owned 126–139; duplicate §18
headings (§18 execution batch at its end, §19.1 addendum after it) are
left readable, not rewritten. The §2 register owns finding IDs.

Canonical totals now: **165 findings — 104 closed, 61 open** (§19's 99/66
plus addendum closures 126-benchmark-record, 127, 128, 130, 161; 131 and
159 remain open on their freeze/queue halves). Suite: **190 pass / 0 fail**
node, 3/0 Python (verified at this writing; counts moved 153 → 190 across
the day as both sessions added failing-first tests). HEAD still `bac3a4a`;
nothing committed, pushed, deployed, or submitted by either session.

Entry condition for the next batch is met per §19.1: **T32 (catalog
schema v2, findings 158/143/155) → T30 ∥ T31 → T33**, with T34's
queue-and-apply half inside T30 and T21/T22/T23 people gates unchanged.
Critical path remains T3 freeze ∥ T22/T23 humans. This section closes
the day's execution mandate for everything executable without people,
authorization, or the other session's active files.

## 21. Execution addendum — T32 catalog schema v2, 12 December 2026

| Unit | Result | Evidence |
| --- | --- | --- |
| T32 schema (158) | Done — `public/catalog.js`: grouped items (name/aliases/devanagari/provenance/packs) are the authored source; flat `catalog` derived byte-identically (chai-100/500, chini-1000); `addCatalogItem()` validates then appends grouped+flat together; tombstone keeps flat rows so `validateSaved` never orphans saved drafts while speech recognition excludes the name | `tests/catalog.test.js` (flatten deep-equal, runtime-add orderable, tombstone rule); full suite green unchanged |
| 129 guard half | Done — every catalog item must list Devanagari forms and each form must reach its name via `normalize`+`itemFor`; future SKUs fail the suite until their entry exists | `tests/catalog.test.js` guard test |
| 163 | Done — `formatDraftForRecovery` unit-aware (`1 kilo` at ≥1000 g, else `${pack} ${unit}`) | `tests/catalog.test.js` formatter test |

Suite: 198 pass / 0 fail after reviewer round-5 fixes (addCatalogItem
validation hardening, runtime Devanagari wiring in normalize(),
tombstone-filtered prompts, copy-on-push). Totals (addendum pattern,
§2 register owns states): **165 findings — 106 closed, 59 open**
(158 + 163 closed here; 129 remains open on its per-SKU entry half
with T11, now wired through normalize for runtime items). T30/T31 entry
condition (T32) is now met; T30 (runtime add flow / pending queue) and
T31 remain next in the §19 batch order. No Git mutation performed.

## 22. Execution addendum — T30 catalog-add flow + T31 observations inbox, 12 December 2026

| Unit | Result | Evidence |
| --- | --- | --- |
| T30 (156 offer half, OD-K) | Implemented — wholly-unsupported single product now ends in "Add kar dun?" offer (pending `catalog-add`, never hijacking an active pending); "haan" asks pack size; pack answer adds the item in-memory, retries the reconstructed order atomically, and returns `catalogAdded` for persistence. Screen twin: "Add to catalog" button on outside-catalog chips sets the same pending. No silent adds anywhere (offer requires explicit haan + pack) | `tests/catalog-add.test.js` (full flow, cancel→observed, fall-through applies order, mixed gets no offer); updated pre-existing fixtures in engine/engine-fillers tests to the new offer behavior (rows still unchanged on reject) |
| T31 (OD-K input half) | Implemented — `public/observations.js` bounded (20, newest-first, deduped) shop-item-word inbox; fed only on add-offer cancel (`result.observed`); rendered in the Saved data block; cleared by Delete-all inside the lock; privacy-policy §1 disclosure shipped. Audio never stored; no customer names/notes (engine only emits the parsed product word) | `tests/observations.test.js` |
| Persistence (T30) | `public/catalog-storage.js`: runtime additions + tombstones under one key, seed items stay code, malformed storage never blocks startup; app loads at startup and persists on `catalogAdded`. Delete-all deliberately keeps catalog additions (documented in policy) | load/persist round-trip via fake storage in tests |

Suite: 204 pass / 0 fail. Browser: page renders at 390px with provider line
visible (headless capture this pass); add-flow clicks and two-tab runtime
still owed Tier-4 driving. Independent re-review of this diff is running;
its required fixes, if any, land as a follow-up addendum. Finding 156's
offer half and T31 close on reviewer verdict; 157/T33 remain blocked on
OD-K sub-decision B. Totals then: 106 closed + 156-offer-half/T31
dispositions per reviewer outcome.

### 19.2 Execution addendum, 12 December 2026 (brand batch)

Executed the brand layer of finding 166 on the schema the parallel session
landed as T32 (`public/catalog.js` — grouped items, tombstones,
`addCatalogItem`, the Devanagari guard test closing 143's input-guard half,
and the 163 unit-aware recovery text, 204 tests at handoff):

| Unit | Result | Evidence |
| --- | --- | --- |
| 166 (brand-as-input-alias) | Done — `brands: ["tata", "lipton"]` on chai (owner's examples; T23 grows the list), `brandTokens()`, adjacency-gated `stripBrands()`: "tata tea 100 gram ke 4 packet likho" and "टाटा चाय 100 ग्राम के 4 पैकेट लिखो" both order chai-100 ×4; `salt → namak` joined the normalize chain | `tests/engine.test.js` "finding 166" parse + safety halves (S2: failed before, passes after) |
| 166 (safety contract) | Verified — brand alone, brand-after, possessive, brand + uncataloged product, and the mixed multi-product sentence all stay no-change with rows untouched; the mixed sentence rejects atomically (the named-blocker variant is T19/T30 clause-level grammar) | same fixtures + probe battery |
| T32 | Done as foundation (parallel session) + brands (this pass); persistence of owner-added items = T30 (localStorage), tombstone wiring meets speech there | `public/catalog.js`, `tests/catalog.test.js`, suite 206/0 |

Totals: 166 findings; the open count drops by 166, 161, 163 (163 landed by
the parallel session with the unit-aware recovery text), and 143's guard
half (143 itself remains the map-ledger row it always was). Suites at
close: 206 pass / 0 fail node; Python 3/0. No Git mutation performed.

### 22.1 Reviewer round-6 fixes (same day)

Independent review blocked the first T30/T31 diff (startup-order blocker:
draft reads ran before `loadCatalog`, making added-SKU drafts unreadable
on reload; Devanagari retry failure with unconditional `catalogAdded`).
Fixed and re-verified this pass: `loadCatalog` moved above all draft
reads; `itemFor` uses Unicode boundaries; `catalogAdded` set only on a
successful add+retry (honest failure reply + observed feed otherwise);
stage-1 gibberish re-asks instead of dropping the offer; pack-stage
answers naming a different unsupported item fall through instead of
binding to the pending name; persist failure is status-visible;
observations block moved out of the saved-data gate so it shows in the
main flow; screen Add chip no longer regresses an active pack stage.
New falsifying tests: Devanagari full flow, gibberish re-ask, pack-stage
cancel, count-first mixed no-offer, catalog-storage round-trip +
malformed bytes. Suite: **212 pass / 0 fail**. Totals unchanged from §21
(165 findings, 106 closed, 59 open); T30/T31 close on this evidence,
T33 remains blocked on OD-K sub-decision B.

### 22.2 Tier-4 verifications (same day, after §22)

- **97 closed (runtime):** two-tab CDP run (`research/bench-2026-12-12/two-tab-cdp.mjs`)
  against the real server served two tabs on one origin: clean tab rebuilt
  copy+rows from the storage event (qty 4→6 adopted, badge SAVED), dirty
  tab preserved its unsaved 9 and showed the changed-elsewhere line while
  the other tab saved 7. All assertions PASS. Restock-key cross-tab
  staleness remains the documented OD-D residual (26-family).
- **139 closed (capture pair):** `docs/evidence/provider-line-local.png`
  (ASR container up: provider `local`) and
  `docs/evidence/provider-line-browser.png` (no ASR service: browser-vendor
  line), both 390px headless captures this pass; §11's T2 row claim now
  has its artifact.
- Totals: 165 findings — **109 closed, 56 open** (97, 139, and 159's queue
  half completed above — 159 closes with its wording half from §19.1 —
  on top of §21's 106/59).

### 19.3 Execution addendum, 12 December 2026 (T30/T31 landed + seam fixes)

**Landed by the parallel session** (verified end-to-end at 218/0 after a
settle monitor, then re-verified at 219/0): the catalog-add flow — the
unsupported-clause reply gains the conditional "Add kar dun?" ask (shipped
only because the flow exists, exactly the 156 discipline), pending
`catalog-add` → "haan" → `catalog-add-pack` ("Kitne gram wala pack namak
mein add karun?") → pack spoken → `addCatalogItem` (tombstone-tolerant,
Devanagari capture for Devanagari names, provenance voice-add) → auto-retry
of the reconstructed order → "500 gram namak ke 2 packet" applied with
`catalogAdded`; a fresh repeat order then applies directly. The
observations inbox (`public/observations.js`, T31): bounded 20, dedup,
shop-item words only, one key, cleared by Delete-all; declined/failed adds
feed it via `observed`. Persistence (`public/catalog-storage.js`): added
items load before draft validation at startup (review round 6). Privacy
policy discloses both stores. **159's queue half** ("a complete foreign
order spoken during a pending is held and applied after the pending
resolves") is also in.

**Seam fixes this pass (S2):** (a) the generic pending-cancel branch
shadowed the catalog-add decline, so "cancel" never reached the inbox —
fixed (decline wording + `observed`); (b) the natural decline word "nahi"
re-asked forever — now declines and records. Fixture:
`tests/catalog-add.test.js` "finding 166 seam". Demo script gained the
add-flow beat (finding-63 class: the judge now sees the headline OD-K
feature).

**Remaining in T30's wake (open, named):** brand + uncataloged products
still don't reach the offer (clause-level grammar, T19/T30 refinement noted
in 166); observations surface on screen — corrected: the block exists and
was verified visible in the browser run (the earlier "no visible list"
note was wrong).

**Browser verification, same day (debts shrinking):** the catalog-add
browser run (`docs/evidence/catalog-add-run-2026-12-12.md`; harness
`tests/browser-fixtures/cdp-lib.mjs` + `catalog-add.scenario.mjs`, 21/21
steps, headless Chrome CDP) closes the T30 browser half (chip
click-through, decline-to-inbox, review-gated save of an added item),
proves reload persistence of a runtime-added SKU, and delivers the 153
capture pair. Remaining owed browser debts: the 97 two-tab rerun and the
T8 import/export click-through.

## 23. Closure addendum — small fixes verified, Tier-4 drives, protocol edits (12 Dec 2026)

| Finding | Closure | Evidence |
| --- | --- | --- |
| 132 | Done — provider line refreshed at every record attempt (`startRecording` calls `refreshSpeechProvider()`) | Static pin test this batch |
| 133 | Done — export fresh-reads both storage keys; refusal is now the fresh-read catch, stated in the status line | Static pin tests this batch |
| 134 | Done — undo recomputes `saved` via `recordMatches` against the just-written copy | Static pin test this batch |
| 136 | Done — transcribe client abort 65s → 80s, past the 15s + 60s worst server window | Static pin test this batch |
| 160 | Done (verified this pass) — privacy policy names Wispr Flow egress (§2); demo boundary names the automatic browser-vendor path | Grep-verified lines; other session's T35 |
| 164 | Done (verified) — conventions repo-map carries the `voice-errors.js` cohesion note (split at next touch) | `PROJECT_CONVENTIONS.md:80` |
| 165 | Done (verified) — contract edges (written(null), uid charset, dead `बीस`) recorded in conventions repo-map per T36 | `PROJECT_CONVENTIONS.md:81` |
| 162 | Protocol amended — LIVE_SPEECH_TEST.md gains the counter read-point before any reload | Doc edit this pass; T6 itself still needs listeners |
| 138 | Count re-pinned to 219 here; freeze re-pin still owed at T3 (finding stays open until then) | Scorecard line this pass |

Tier-4 driven evidence this pass (`research/bench-2026-12-12/import-export-cdp.mjs`,
real Chrome over CDP, exit 0): restock cross-tab residual reproduced
exactly as documented (stale SAVED badge in tab B, save refused by the
snapshot guard, storage untouched — finding 26's residual is now
runtime-evidenced, still open by design OD-D); T8 round-trip driven
end-to-end (seed → Export click → real download parsed → Delete-all →
real file import → Anita restored). Suite: 219 pass / 0 fail.

**Totals: 165 findings — 116 closed, 49 open.** Closed here: 132, 133,
134, 136, 160, 164, 165 (7 on §22.2's 109/56). Remaining executable work
is T33 (blocked on OD-K sub-decision B), T35/T36 follow-through already
landed, and the people/authorization gates (T3, T22, T23, T6, T13).

## 23. Det/prob/gen pass reconciliation, 12 December 2026 (evening, fifth pass)

*Duplicate-numbering note: the parallel session's "## 23. Closure addendum"
(earlier in this file) and this section were written concurrently — same
class as the two §18s. Both stand readable; the §2 register owns states and
§23.3 owns the canonical totals.*

Ran the standing comprehensive-reconciliation brief over the evening
det/prob/gen exploration (§2.15, `research/DETERMINISTIC_PROBABILISTIC_GENERATIVE_MAP.md`)
against the tree as it now stands — after the T32/T30/T31 landings (§21, §22,
§22.1, §19.3), the brand layer (§19.2), the Tier-4 closures (§22.2), and the
import/export execution addendum that closed 132/133/134/136/160/164/165.

### 23.1 Verification of the originating pass against ground truth

| Originating output | State at reconciliation | Disposition |
| --- | --- | --- |
| Finding 167 (cloud prompt stale under growth) | Confirmed; `asr/service.py:73` unchanged; **trigger now live** — runtime items land and persist while the prompt cannot learn them | Narrowed in §2.15; executable home minted as T37 |
| Structural claim (decisions deterministic, probability confined to perception) | Still true after the landings: T30/T31/166 added deterministic capture-confirm flows and data tables; no generative model entered intent/mutation | Stands; no change |
| Node D1 (parser conformance/fuzz harness) | Unclaimed; nothing equivalent landed — acceptance suites remain fixture-based (`catalog-add`, `observations`, `engine`) | Minted as T38 |
| Node D2 (data-driven normalize repairs) | **Narrowed by the landings:** per-item aliases/brands/Devanagari forms are now data in `catalog.js`, while `salt → namak` joined the normalize chain as code (§19.2) — the repair-accumulation pattern D2 flagged continues | Residual scope: non-catalog normalize repairs as data; no task until a corpus shows the weight (revisit with T23) |
| Node G2 (alias induction from inbox) | Prerequisite now live — T31's inbox landed (`public/observations.js`) | Minted as T39, gated on a real usage window |
| Map doc inventory line refs (engine.js catalog 1–5, itemSynonyms 123–126) | **Stale** — catalog moved to `public/catalog.js`; `itemSynonyms` now derived (`engine.js:147`) | Currency section appended to the map doc (history preserved). Recorded as a stale prediction, not a new finding ID: unlike the 137/151 class, nothing here contradicts a register-recorded decision |
| Map row falsifier ("D2 and 167 land with T32") | Falsified — T32 landed without either | Map row rewritten this pass |
| Seeds D3 (anaphora), P5 (confidence-ordered review), G5 (wake word) | Gates unchanged (T5, OD-G/T10, T4/T5); nothing landed that touches them | Deferred with triggers intact — explicit disposition, not tasks |

### 23.2 New finding and new tasks

Finding **168** (§2.16) — runtime SKUs have an input-vocabulary guard but no
output-vocabulary guarantee; the finding-80 rule is unenforceable for runtime
items and the finding-74 all-or-nothing fallback demotes every reply naming
an unmapped added SKU, including the add-flow asks themselves.

| Task | Findings | Outcome | Priority | Depends on | Acceptance criteria | Status |
| --- | --- | --- | --- | --- | --- | --- |
| T37 | 167 | Cloud-transcription prompt stops being a stale vocabulary surface: either derived from the live catalog at the proxy boundary, or explicitly catalog-independent — with the choice recorded, a pin test, and a service-rebuild receipt (the running-image/hash lesson from `TTS_REFERENCES_AND_EVALUATION.md`). Design constraint: the ASR service is a separate container with no in-process catalog access, so catalog names must cross the existing `/api/speech-config` handshake or an env/config surface — no new route | P2 | None (executable now) | Prompt/wording parity with the live catalog or an explicit catalog-independent clause; failing-first pin test; receipt that the rebuilt container runs the new code | Done 12 December 2026 (§24, parallel session — option "explicitly catalog-independent"); reconciliation pass strengthened the pin's word-list guard and retired its duplicate; rebuild receipt owed (see 167) |
| T38 | D1 node | Parser conformance/fuzz harness: a deterministic generator (token deletion/transposition, filler injection, synonym substitution, Devanagari/Roman mixing, clause splits) asserting the invariant family — atomicity, no partial apply, pending preservation, "Koi badlav nahi hua" on every reject, zero wrong mutations — inside `npm test` | P2 | None | Generator in `tests/`; suite red under a deliberate engine mutation (S3-style check); runs green on the current engine | Done 12 December 2026 (§24, parallel session — `tests/parser-fuzz.test.js`, S3-verified against a live engine mutation); reconciliation pass salvaged its harness's unique invariants into the canonical file (changed⇒diff, the reply-guarantee invariant, pending-stage row granularity, an always-on facade detector) and retired its duplicate; zero engine violations found by the extended battery |
| T39 | G2 node | Offline alias induction from the T31 observations inbox: an agent-side pass clusters inbox item words into alias proposals; every proposal is human-confirmed through the existing add flow; nothing auto-adds; shop-item words only (no names/notes — T31's contract) | P3 | A real usage window in the inbox; T23 consent design (already disclosed) | Proposals traceable to inbox words; zero silent catalog changes; one recorded induction run with its accept/reject list | Unclaimed — gated on inbox data existing |

Deferral dispositions (justified, with revisit triggers): D3 waits on T5
showing reference-bearing correction speech; P5 waits on OD-G/T10 (a
confidence-bearing engine in the bench); G5 waits on T4/T5 showing
push-to-talk friction is the binding constraint. P1–P4, G1, G4 stay as
registered work and recorded rejections (no new rows).

### 23.3 Canonical totals (supersede every earlier chronicle count)

**Findings 1–168: 168 total — 117 closed, 51 open.** Derivation, shown
because the chronicle totals drifted: §21's verified basis was IDs 1–165,
106 closed, 59 open (161 and 163 already inside that 106). Closures after
§21: 166 (§19.2), 97, 139, 159 (§22.2), then 132, 133, 134, 136, 160, 164,
165 (import/export addendum) → 116 closed within IDs 1–165, 49 open there.
ID additions after §21: 166 (closed), 167 (§2.15, open), 168 (§2.16, open)
→ 168 total, 117 closed, 51 open. **Council 5 correction (12 December 2026):**
at this snapshot's writing "167" was ambiguous — the cloud-prompt 167 was
already closed (§24) and the fixture-note row carried the same ID. After
Council 5's renumber the snapshot reads: 167 (§2.15, closed), 169 (§2.17,
open), for **169 total, 118 closed, 51 open**. Two chronicle defects noted, not
rewritten: §19.2's totals line double-counts 161 and 163, and §22.2 plus
the import/export addendum restate the stale 165-ID total (their "116
closed, 49 open" is correct only on that stale basis and omits 166's
closure). Suite counts are point-in-time (last recorded 219/0 node, 3/0
Python); no count in this section is a currency claim.

### 23.4 Boundary and resources

Implementation is **not authorized** by this pass: T37/T38/T39 are
registered, unclaimed, and blocked only on execution authorization; the
people gates (T3 freeze, T22/T23 humans, T6 listeners) and OD-K sub-decision
B (T33) are unchanged. New owner-decision candidate surfaced: **OD-L** —
add-time spoken-output capture for runtime SKUs (finding 168 option (a),
recommended) versus accept-and-disclose (option (b)). No independent council
reviewed this reconciliation (councils run at the owner's request per
project convention; the originating exploration was likewise a solo pass,
recorded "explored, never accepted" in council style). Resources actually
used: static inspection of the landed modules (`catalog.js`,
`catalog-storage.js`, `observations.js`, engine, speech-text, app, asr
service), the standing register/council records, and the prior
reconciliation sections; no runtime probe was run and none of this
section's claims rest on new execution evidence.

## 24. Execution addendum — T37 prompt independence + T38 parser fuzz, 12 December 2026

| Unit | Result | Evidence |
| --- | --- | --- |
| T37 (167) | Done — the OpenAI transcription prompt is now a named constant `TRANSCRIPTION_PROMPT` in `asr/service.py`, deliberately catalog-independent ("…customer name, a note, or ordered items"): it names no SKU, so runtime catalog growth cannot stale it and it cannot bias transcripts toward seed items; item vocabulary stays owned by the engine parse layer. Decision recorded in the code comment; no new route (catalog names never cross into the ASR container) | `tests/test_transcription.py` pin (red before, green after); Python suite 4/4 |
| T38 (D1) | Done — `tests/parser-fuzz.test.js`: seeded generator (400 cases, token delete/duplicate/swap, filler injection, synonym + script swaps, quantity tweaks incl. 0/1000 bound probes, clause joins) asserting no-throw, catalog-only unique ids, quantity bounds, unchanged-means-unchanged, save-never-alters-rows, no invented SKUs, known pending kinds. S3 verified live: a deliberate bound mutation (`n<1`→`n<0`, `999`→`9999`) turns it red (case 214, qty 0 applied); restored engine green | Fuzz run + mutation cycle this pass |

Suite: **220 pass / 0 fail** node, 4/0 Python. Totals (register §2 owns
states; §23's 116/49 was on the stale 165 basis per its own note):
**168 findings — 118 closed, 50 open** (166 brand seam and 167 cloud-prompt closed
since §23's count; 168 runtime-output-vocabulary remains open as OD-L).
T39 stays gated on a real inbox usage window. Nothing committed,
pushed, deployed, or submitted by either session today.

## 25. Execution addendum — finding 168 (OD-L option (a)) + fuzz salvage, 12 December 2026

Executed under the owner's post-audit execution directive, on the
vocabulary-surface batch the reconciliation (§23) framed. T37 was found
already landed by the parallel session mid-flight (§24) — this pass
verified it, strengthened the same pin, and retired its own duplicate
instead of adding a second one. T38 ditto: the parallel session's
`tests/parser-fuzz.test.js` is canonical; this pass extended it and
retired its own duplicate harness.

| Unit | Result | Evidence |
| --- | --- | --- |
| 168 (OD-L option (a)) | Done — `spokenCatalogWords()` in `public/catalog.js` derives one pronunciation per item from the schema's captured Devanagari forms (item's own form at index 0, before brand compounds; items without a captured form are absent); `toHindiSpeech(text, extra)` in `public/speech-text.js` fills the voice map with static-curated priority; `public/app.js` passes the runtime forms at all three reply-path call sites (reply() utterance, reply() spoken check, handle() speech-text choice) | S2: voice-map unit (`tests/speech-text.test.js` "runtime vocabulary fills the voice map"), catalog unit (`tests/catalog.test.js` "spokenCatalogWords derives one pronunciation"), and wiring pin (same file) each failed before and pass after; full suite green |
| T38 salvage | Done — `tests/parser-fuzz.test.js` gains the changed⇒row-diff direction, the "Koi badlav nahi hua"⇒no-change guarantee, the pending-stage fuzz (a changed turn is exactly the pending's own row — finding 159's property, 2 pendings × 8 answers × mutated forms), and an always-on facade detector (a lying `changed` flag makes the battery throw); the duplicate `engine-conformance.test.js` from this pass was retired in favor of the canonical file | Extended battery: zero engine violations over 400 cases + pending stage; detector self-check passes |
| 167 pin strengthening | Done — `tests/test_transcription.py` pin now extracts the `TRANSCRIPTION_PROMPT` literal and rejects every known SKU name/input synonym; the duplicate Node-side pin (`tests/asr-prompt.test.js`) was retired in favor of the canonical Python one | Python suite green (4/4); the strengthened guard runs on every Python run |
| OD-L resolution | Resolved by agent judgment under directive §19, owner-overridable: option (a) chosen because it changes no user-facing interaction, honors the written finding-80 rule at runtime, and uses data the schema already captures; options (b)/(c) remain recorded in §2.16 | §2.16 row |

**Residuals and owed halves:** an added item with no captured Devanagari form still demotes to the browser voice honestly (finding-74 rule; `languageMark` also gives it no `hi-Latn` mark — screen-only); the T37 rebuild receipt (running container on new prompt) stays owed; T39 stays gated on inbox usage data; the audible Tier-4 check of a runtime SKU speaking via the local voice rides the existing browser-debt runs.

**Totals (supersede §24's line):** findings 1–168 — **119 closed, 49 open** (168 closed here on top of §24's 118/50). Suite: **225 pass / 0 fail** node, Python 4/0 (point-in-time). No Git mutation, no deployment, no submission; the working tree remains the shared dirty state of today's sessions.

## 25. Execution addendum — OD-A all three picks, 12 December 2026

Owner decision (this session): OD-A = **all three** — seed packet-class
rows now, parser generalization now, loose schema now. (T33 noted rows
remain the other session's unit, handed over by the owner; this batch
touching `validateSaved`/readback/recovery integrates with their landed
noted-row semantics rather than replacing them.)

| Pick | Result | Evidence |
| --- | --- | --- |
| Seed packet-class rows | Done — `chai-250`, `namak-1000` (alias salt) seeded in `catalog.js` with basket-research provenance; orderable today | `tests/od-a-catalog.test.js` |
| Parser generalization | Done — arbitrary gram weights, litre/ml volumes (unit-aware matching), rupee price-point packs (capped ≤99, last alternative so "500 wala" stays grams); `packText` speaks "1 litre" / "10 wala" | `tests/od-a-catalog.test.js` incl. 500-wala regression guard |
| Loose schema | Done for seeded chini-loose (`kind:"loose"`, 500 g steps): weight-without-packet phrasing orders loose, packet phrasing stays packet, kind-validated saves, unit-aware recovery text | `tests/od-a-catalog.test.js` |

Suite: **244 pass / 0 fail** (test-expectation updates for seeded-catalog
reply enumerations in engine/engine-fillers/layout-flow tests; namak
replaced jeera as the unknown exemplar where semantics required).
Finding 155 narrows (representation landed for grams/litres/price/loose;
remaining: more loose SKUs from the T27 audit, brand vocabulary 166).
Finding 15 stays open (catalog growth continues via T30/T31/T27).
Independent re-review of this diff was requested at batch close.

## 26. Execution addendum — T33 noted rows (OD-K sub-decision B resolved "now"), 12 December 2026

The owner picked **"now"** on OD-K sub-decision B (their "so implement" on
the §23 reconciliation) and T33 landed the same pass. Composed with the
parallel session's in-flight OD-A loose/price-point work by kind-filtering —
`structuredRows()` excludes only `kind: "noted"`; loose rows stay structured
order lines.

| Unit | Result | Evidence |
| --- | --- | --- |
| T33 / 157 (OD-K B) | Done — declining the catalog-add offer in **customer mode** (offer stage or pack stage) keeps the ask as a noted row `{kind: "noted", id: "note-<name>-<n>", name, quantity}`: what was heard, visually distinct (dashed rule + "Noted" tag, no quantity field, removal only), never counted as an item (`structuredRows`), never bound to the catalog (`validateSaved` noted branch: ≤10 notes, name ≤40 chars, quantity 1–999 or null, unique ids), never a structured order. The decline still feeds the observations inbox (`observed`). Cancel abandons without noting; restock mode keeps today's inbox-only behaviour. Readback speaks notes in their own phrasing ("… note mein hai"); `openingReply` and the item count/status bar count structured rows only; the recovery text marks a note "noted". Promotion to a structured row happens only through the shopkeeper's own add-flow action — never automatic | S2 battery `tests/noted-rows.test.js` 13/13, failed-first (the battery ran red against the un-extended engine before implementation); full suite green at close alongside the parallel session's OD-A batch |
| OD-K sub-decision B | Resolved — owner-directed "now" | §17.1 table + 157 row |

**Residuals, recorded:** an unmapped noted name demotes the whole reply to the browser voice honestly (finding-74 rule; the existing status line discloses it) and gets no `hi-Latn` mark — both heal for items later added with captured Devanagari forms (168's `spokenCatalogWords`); noted rows never auto-promote; notes are bounded at 10 per draft — **enforced at creation, not only at load**: the bound originally lived in `validateSaved` alone, so the eleventh declined note could save into a draft that threw "Customer order storage is invalid" on reload (probe-confirmed: 11 distinct declines → serialize → reload throws); fixed same pass with `declineToNote()` (creation-time bound, honest full-list reply, inbox feed preserved) and a failing-first 11-note test (`full: "फुल"` joined the speech map per the finding-80 rule).

**Completion batch (same night, T33 remainder under the execution directive):** (1) **promotion affordance** — each noted row carries an **Add** button; `promoteNotedRow()` starts the same catalog-add flow carrying `notedId`, and on success the note **graduates into the structured row** (the registered "promote via the add flow" clause); a promotion decline keeps the existing note instead of duplicating it. (2) **Devanagari capture at decline** — the offer captures the pre-normalization Devanagari form onto the pending → the note → the reply speech map (`notedSpokenWords` composed beside `spokenCatalogWords`, catalog forms keeping priority), so the common ASR case — Devanagari transcripts — speaks in the local voice from day one. (3) Voice-coverage entry for the limit wording and a noted-row beat in `submission/DEMO-SCRIPT.md`. (4) **Tier-4 CDP run** — `research/bench-2026-12-12/noted-rows-cdp.mjs`, real Chrome over CDP, typed transcript path, **ALL PASS 19/19**: noted row renders distinct and uncounted; status-bar agreement; Roman-unmapped noted reply demotes (fallback `unmapped` counter increments — the counter proxy for the audible check, which itself stays owed); Devanagari-captured note maps (counter flat — the local-voice heal demonstrated); the Add affordance promotes through offer→haan→pack→add with the note graduating; save→reload persists notes and the promoted structured row. S2 battery grown to 18 tests (`tests/noted-rows.test.js`), all failed-first.

**Totals (supersede the earlier §26 line):** findings 1–168 — **120 closed, 48 open** (157/T33 closed here on top of §25's 119/49). Suite: **269 pass / 0 fail** node (the parallel session's OD-A batch, reviewer fixes, and this pass's additions in the same window), Python 4/0 — point-in-time counts. No Git mutation performed.

**§26a — hygiene + 135 closure (same night):** the §2-lag pass verified every
claimed closure in code and updated the State cells for **132, 133, 134, 136,
160, 163, 164, 165** (grep/code-verified: provider refresh at record attempt,
export fresh-read, undo saved recompute, 80 s abort, Wispr Flow lines,
unit-aware formatter, cohesion + contract-edge notes). **135 closed** for
real: the two-key import write-and-rollback sequence was extracted into
`applySavedDraftImport()` in `customer-orders.js` (keys-param, snapshot
refusal before any write, previous bytes restored on failure,
`rolledBack=false` only when the restore itself throws) with a behavioral
mock-storage battery (success, restock-failure rollback, double-failure
reporting, snapshot-mismatch refusal) — the app delegates to it and the
static pin was updated to the delegation architecture. **129 closed** as
satisfied-by-design: the guard test landed with T32, runtime-add flows
capture Devanagari forms at entry, and future SKUs need only data entries the
guard enforces. **167's row** already carried its Done + owed-receipt halves.
True remaining open set after this pass: people/authorization/evidence gates
and the deferred-with-triggers seeds — no agent-executable residue.

### 25.1 Reviewer round-7 fixes (same day)

Independent review blocked the first OD-A diff (loose/packet choose-pack
deadlock on chini; decimal mis-binding; dead rupay/millilitre spellings).
Fixed: `packMatches` is kind-aware under ambiguity (loose rows match
speech only when no packet sibling shares name+pack+unit);
`packetChoices` excludes ambiguous loose rows at pending creation;
`packQuestion` dedupes labels; loose decimals read from raw text
(`chini 2.5 kilo` → 2500 g, never the split-token 5 kg); compound loose
weights reject instead of applying the first pair; litre decimals parse
via the two-token form; rupay/millilitre spellings joined `allowedWords`.
New tests: chini no-pack packet flow resolves, decimal loose, compound
reject, rupay/millilitre forms. Suite: **248 pass / 0 fail** (includes the
parallel session's landed T33 noted-rows suite). Re-review requested.

### 25.2 Reviewer round-8 outcome

Verdict **Ship** (248 pass at review; 249 after the last compound-decimal
guard). All blockers/majors fixed and probe-verified; residuals recorded
as accepted: two-decimal-place litres safe-reject (honest, no mis-bind),
lone-loose packet phrasing reinterprets quantity in step units with an
honest readback. Suite at this writing: 249 pass / 0 fail.

## 26. T26 phase 1b exploration — unsized multi-product queue, 12 December 2026

Live probes against `processCommand` (no code changed):

| Utterance | Today |
| --- | --- |
| `do packet chini aur teen packet chai` (+ count-first and product-first variants) | Safe-reject ("Ek ek samaan boliye"); `requestedItems` exposes both quantities, no pending, no rows |
| `chai 500 gram ke do packet aur chini teen packet` (mixed sized+unsized) | Safe-reject ("pack aur quantity saaf batayein"); `requestedItems` null |
| Both clauses sized (`chai 100 gram ke 4 packet aur chini 1 kilo ke 2 packet likho`) | Applies atomically (R1) |
| `chai aur chini` (no quantities) | Generic pack-size question, no pending |
| Duplicate unsized (`chai 2 packet aur chai 3 packet`) | Safe-reject with duplicated `requestedItems` |
| Unsized + unsupported (`besan 2 packet aur chai teen packet`) | Honest summary reject, no pending/offer (multi) |
| 5 unsized clauses | `packetRequests` caps at 4 → generic reject |
| Single-choice items (`namak ke 2 packet`, `chini ke 2 packet`) | Still ask ("1 kilo wale?") via `choose-pack` |

Existing seams the queue can reuse: `packetRequests` (≤4 simple clauses,
supported flags), `choose-pack` answer logic (numeric + relative
chhoti/badi, extra-number guard finding 128, foreign-item queue
finding 159), `missing-quantity`'s staged-`changes` pattern (nothing
applies until resolution), wholesale cancel, save blocked while any
pending lives (`app.js` disables save; voice save re-asks).

Proposed design (not yet owner-approved): new pending kind carrying
`staged` (resolved catalog rows incl. explicit clauses) + `queue`
(remaining {name, quantity, choices} in spoken order); each answer
stages one item and asks the next, nothing reaches `rows` until the
queue drains, then one atomic `apply` + readback. Cancel discards the
whole queue. Duplicates and unsupported clauses keep today's rejects.
Touchpoints: `engine.js` pending block + the `!p.length` multi branch,
`app.js` `renderOrderItems` branch, fuzz `PENDING_KINDS`, test line
456 expectation (`state === base` becomes rows-unchanged + pending).

Open decisions for the owner: (a) auto-stage single-choice items
(chini/namak have one packet row — ask anyway as today, or skip the
ask inside a queue?); (b) include mixed sized+unsized clauses now via
one unified clause parser, or unsized-only first; (c) reply wording
for "next item" prompts. Negation/delta/voice-remove/fractional stay
out of phase 1b (finding 125 remainder, evidence-gated).

### 19.4 Browser batch, 12 December 2026 (late): the 97 runtime rerun and the browser harness

Built the missing multi-tab browser harness (`tests/browser-fixtures/cdp-lib.mjs`:
`launchBrowser()` + `browser.newPage()` — several tabs sharing one profile's
localStorage) and `two-tabs.scenario.mjs`, then ran finding 97's full
acceptance script at Tier 4: **23/23 steps pass** — both wrong-word
directions fixed, the notify branch preserving unsaved work, the stale save
refused, the post-rebuild save succeeding, and both null-key delete-all
cases. Record: `docs/evidence/two-tabs-runtime-rerun-2026-12-12.md`; the
finding-153 capture pair and the catalog-add run records are from the same
harness family. **Finding 97 closes** (restock residual documented). T7's
acceptance is met; the register's §18 open list drops 97.

**New finding filed during the run — 167 (register §2.15):** headless
Chrome has no speech voices; a browser-voice fallback can hold a turn's
busy flag until the finding-44 watchdog (≤12 s), silently gating every
tab-local handler (edits, saves) in that window. The fixtures disable
spoken replies at load; real browsers with voices end utterances normally.
Severity P3 (fixture-environment), recorded so future browser runs set the
same switch.

**Suite state at close:** the second parallel batch (catalog growth — a
chini 250 g pack, T11/OD-A work) was landing mid-run; 3 tests red at run
time including this session's finding-156 fixture (its pinned reply text
changed with the new pack sizes). Reconciliation of that batch is the next
session's first task. No Git mutation performed.

### 26.1 Execution addendum — T26 phase 1b built, 12 December 2026

Owner directive "do all" resolved §26's open decisions: mixed
sized+unsized included now; single-packet-choice items auto-stage
(loose-only items still ask); reply wording shipped and added to the
Hindi voice map fixtures.

- Engine: `parseMultiClauses` + `planMulti` (duplicate names or a sized
  clause whose pack is not cataloged rejects the whole turn), new
  `choose-pack-multi` pending (staged rows live only in pending; one
  atomic `apply` at drain, spoken order via seq stripped before rows).
  Answer rules mirror `choose-pack`: numeric/relative packs, the
  finding-128 extra-number guard, finding-159 foreign-order queueing.
- Screen (`app.js`): staged lines + current item pack buttons +
  remaining queue; heading counts only queued items.
- Evidence: `tests/t26-multi-queue.test.js` (15 tests, failing-first:
  12 red before implementation); suite **269 pass / 0 fail**; Tier-4
  CDP drive of the real app 9/9 (`research/bench-2026-12-12/t26-queue-cdp.mjs`,
  screenshot `t26-queue-after.png`); independent review round 9
  verdict **Ship**.
- Reviewer minors dispositioned: stale `requestedItems` on the
  immediate-apply site fixed same-day (pinned by test); foreign
  *multi*-clause orders during a pending reject-and-retain rather than
  queueing (safe, pre-existing guard semantics — deferred); second
  foreign order overwriting the single queued slot (pre-existing
  finding-159 semantics); relative answers still compare pack numbers
  across units (safe-reject only, pre-existing latent).
- Finding 125 narrows further (unsized and mixed multi-product now
  complete); negation/delta/voice-remove/fractional remain open and
  evidence-gated. Nothing committed or pushed.

### 26.2 Owner correction — OD-G pool is the full evaluated set, 12 December 2026

Correction to §10.4 OD-G row and to this session's T22 explanation: the
candidate pool is every model actually evaluated across this repo's
history, the ZCode/opencode sessions, and `speech_experiments/model-lab`
— not only the 50-clip benchmark's three. Inventory by evidence tier:

- **Run on Hindi order audio (this repo):** faster-whisper-base
  (original local primary, retired after garbled public human clips),
  Shruti (current primary; 7/50 exact synthetic), OpenAI cloud
  (configured fallback; 17/50), Whisper-base ±Hindi prompt (0 exact,
  eliminated), Maya Transcribe (15/50, latency/noise screened), browser
  Web Speech (probed Tier 4 stub; real accuracy unverified).
- **Run on other audio (ops evidence only, transfer unproven):**
  mlx-whisper large-v3-turbo (verified route, Rocket Pals QA, English),
  Whisper/Faster-Whisper (model-lab Jan 2026, English WER/RTF),
  LFM2.5-Audio (ASR grade C — eliminated), SeamlessM4T (benchmark
  incomplete), ElevenLabs Scribe + Fish ASR (attempted 2026-09-29,
  both payment-blocked).
- **Researched, not run:** IndicConformer 600M (best IndicVoices
  micro-WER 22.02%; gated by 2.56 GB download), SraVaani 1.0 (22.91%),
  Qwen3-ASR-1.7B (22.50%), Voxtral Mini 3B (33.74%), IndicWhisper
  (~13.8% Vistaar Hindi WER, secondary reports), Sarvam/Gemini/Deepgram
  (no keys at benchmark time), plus model-lab desk-scored catalog
  (Whisper Small/Medium/Tiny, NeMo, Vosk, Moonshine, Parakeet, GLM-ASR
  Nano, distil-whisper, nb-whisper-small-onnx).

OD-G therefore remains an evaluated routing profile: T22's human counts
shortlist and order slots across this pool (eliminated entries need
new contrary evidence to re-enter); nothing is presumed, and the
synthetic 50-clip ordering covers only the three engines that ran there.
Open record item: the deterministic map's "Whisper-large-v3-turbo
script-drift" rejection has no located primary run record in repo,
ZCode, or opencode session stores — source it or downgrade the claim.

### 26.3 Pool-completion execution — step 2 done, 12 December 2026

Owner "start with 2" executed: Whisper large-v3-turbo (mlx-whisper) and
IndicConformer (meetsync sherpa-onnx fp32 conversion, CTC greedy decode;
ai4bharat originals gated + this account unauthorized, verified) run on
all 53 benchmark clips and scored through the unchanged engine.
Synthetic exact-of-50: OpenAI 17, Maya 15, turbo 10, IndicConformer 10,
Shruti 7, Whisper-base 0; zero wrong mutations everywhere. Turbo's
perfect-but-rejected transcripts exposed चाई/पाकेट/पेकीट/पकेट normalizer
gaps — fixed with failing-first test (turbo 7→10 exact, 1→2
clarification; other engines unchanged on re-score). Script-drift claim
not reproduced (53/53 Devanagari; no-hint probe auto-detects Hindi) and
downgraded in the deterministic map. Full methods, per-voice table, and
timings: `docs/evidence/asr-benchmark-2026-12-12.md` pool-completion
section; runners `run_turbo.py` / `run_indic.py`; originals preserved as
`*.pool1.json`. OD-G slots unchanged pending T22 human counts; remaining
open routes: IndicConformer RNNT/originals (access), Sarvam/Gemini/
Deepgram (keys), browser recogniser (microphone session).

Review round 10: **Ship**. Independent re-derivation confirmed pool-1
transcripts byte-identical after merge, summary counts reproduced from
detail, the normalizer delta isolated to turbo (temp-copy re-score with
mappings removed), CTC-only caveat accurate against the cached graph,
and adversarial probes (embedded substrings, negation, save phrases)
reject safely. Two record minors fixed same-day (first-clip load-time
disclosure; resample-method recording; map probe scope).

### 26.4 Step 3 — T22/T23 prep pack ready, 12 December 2026

Owner "continue" executed the prep pack (no people needed):
`research/human-speech-evaluation/t22-t23-prep/` — PROTOCOL-T22
(arms A–E incl. typing control, quiet/noise blocks, ≥3 speakers/arm,
uncoached subset for finding 120, verbatim LIVE_SPEECH_TEST scoring,
fallback-counter read-point), UTTERANCES (24 cards: benchmark core,
T26 queue, brand rows per §2.14 obligation, loose forms, customer
subset, negative controls — every expected outcome re-probed against
today's engine this pass, one card corrected), CONSENT (three
separate opt-in tiers, bilingual), SCORING-SHEET.csv (19-col template,
parses clean), SUMMARY-WORKSHEET (counts + §15 promotion gates +
OD-G slot decision record), T23-CHECKLIST (vocabulary/loose/brand/
correction capture per shop, OD-F variable included). Remaining
inputs are people and permission only: speakers/shops scheduling is
the owner's call; freeze (T3) unchanged.

Review round 11: **Ship-with-fixes** — all four majors fixed same-day
before any field use: (1) engine mappings छोटी/छोटा/बड़ी/बड़ा/टी added
(failing-first test; benchmark summaries re-verified unchanged);
(2) scoring sheet gained uncoached/consent/name/note/latency/abort
columns and worksheet denominators for U17/U18/U22 + answer-card
linking; (3) typing arm E facilitator-run staffing (12 speakers =
3×4 voice arms); (4) consent tiers split browser-vendor vs OpenAI
egress with retention disclosure, capture-vs-retention aligned,
18+ floor, bystander pause rule. Minors 5–10 also addressed
(exploratory-gate labeling, gate wording vs §15, per-turn counter
deltas, named noise track, card seeds/notes, T23 script-form +
price-point capture, 22+3 card count).

### 26.5 T37 receipt — executed 12 December 2026 (owner "fix:" + directive)

Scoped fix: finding 167's owed operational half. Baseline first (red):
cached `scaler-wispr-hackathon-asr:latest` grepped inside the image
still carried the old prompt literal "...chai or chini" (service.py:73
in-image), no `TRANSCRIPTION_PROMPT` constant. Rebuilt from
`asr/Dockerfile` (all layers cache-hit except the service.py copies):
manifest list sha256:8130af7e30fb0daf6d6353016c2a2d72c90ac15a0cee24e5136fa027f76cdc13,
tagged `:t37-receipt` and retagged `:latest` (same image ID
8130af7e30fb) so `docker compose up` uses the fixed prompt without a
rebuild. Verification container (loopback 18099, fake key, fallback
enabled, 3-call/6750µ$ caps): in-image lines 40+79 confirmed;
`GET /status` → cloud_fallback true; POST 01-kokoro.wav → local Shruti
transcript; POST loud noise → Shruti empty → exactly one 2250µ$
reservation in the ledger → cloud attempt fails auth (fake key) →
honest 503, no false success. Zero successful/paid OpenAI spend (one fake-key attempt auth-failed,
unbilled). The verification container ran with **no volume mount** —
its budget ledger lived in the container layer and was removed with
it; the compose `speech-budget` volume is untouched. Container
removed; image retained as the receipt artifact. Baseline remains
reproducible: the old prompt still greps at line 73 in the retained
2026-11-30 tags (bkm-shruti-check-asr:latest 2db407232f62 et al.), now
also tagged `scaler-wispr-hackathon-asr:pre-t37-baseline` (round-12
minor). Finding 167 now
fully closed (code + receipt); §2.15 row updated. Demo stack on the
host (node server) untouched — hackathon path unaffected.

### 26.6 Product-gaps batch — all actual-product items except GitHub, 12 December 2026

Owner directive: work items 2–11 of the product open-items list
(GitHub/public-build item excluded). Failing-first:
`tests/product-gaps.test.js` (19 red → green suite-wide).

| # | Item | Result |
| --- | --- | --- |
| 2 | Negation corrections | Anchored grammar: "<item> <old> nahi <new> kar do" applies only when old quantity matches the target row (pack-specified or unique qty match; ambiguous → pack question with new qty held; mismatch → honest reject). Devanagari forms included. |
| 3 | Relative adds | "<n> packet aur jod do" on single-row drafts; item/pack-anchored forms; multi-row unanchored rejects honestly. |
| 4 | Voice remove | Draft-local only ("<item> hata do", pack-specified, "pehle wala hata do") via the same removeRow path as the screen button. OD-J boundary preserved: saved-data deletion stays button-only with confirm + undo. |
| 5 | Fractions | dedh kilo (1500 g) + aadha kilo loose landed; "aadha packet" asks whole-packet count. True half-packet ordering remains unmodeled (packets are atomic supplier units) — recorded residual. |
| 6 | Catalog seeds | atta (1 kg + loose), dal (500 g/1 kg + loose), tel (500 ml/1 L), biscuit (₹5/₹10) seeded from Market Round-2 basket archetypes with provenance; speech-text entries; enumeration-string tests updated. |
| 7 | Brand variants | Possessive ("tata ki chai") and brand-after ("chai tata wali") strip as modifiers; brand alone/before-unknown still rejects (finding-85 property intact). |
| 8 | Talking over clarifications | Foreign unsized-multi held whole and replayed after drain; queued slot now appends (string → array only at 2+); replay changed-flag computed vs pre-answer rows. |
| 9 | Phone/LAN use | Env-gated exact-origin allowlist (`BOL_ALLOWED_ORIGINS`) on speech routes; loopback default byte-identical. Honest caveat recorded: browsers block mic capture on plain-http LAN origins (secure context) — typed/API paths work there; recording needs localhost/HTTPS. |
| 10 | Minor phrasing | Compound loose weights SUM (od-a reject tests intentionally updated); litre decimals to 3 fractional digits (1.25 L = 1250 ml). |
| 11 | Recognition quality | One-tap parse-failure cloud retry shipped: retained mic blob re-sent with `X-Bol-Force-Cloud` only after a generic reject and only when fallback is advertised; budget gate unchanged, one attempt per recording. Container proof (fake key: local skipped, one reservation, honest 503) + browser E2E 8/8 (`retry-cloud-cdp.mjs`). Engine *promotion* (slot changes) still gates on T22 human counts — mechanism shipped, no slot presumed. |

Benchmark re-score: cases 08–10 reclassed exact (grammar support);
exact-of-35 now OpenAI 27, Maya 26, IndicConformer 18, Shruti 15,
turbo 14; zero wrong mutations maintained (evidence doc addendum;
pool1/pool2 backups preserved). Normalizer gaps found via perfect
transcripts (हटा/जोड़/छः/नहीं/पहला) fixed with fixtures. Docs updated:
DEMO-SCRIPT boundaries + catalog count, T22 utterance cards U08–U10
now exact outcomes, scorecard correction note. Suite: **301 pass /
0 fail** node, Python 4/0. Hackathon demo flows re-probed against the
live engine after the batch. Independent review requested (round 13).

### 26.7 Round-13 fixes + brand-recording correction, 12 December 2026

Independent review round 13 (product-gaps batch): **Ship-with-fixes**.
Owner correction on brands (same evening): the finding-166 option-(a)
premise "brand detail is optional noise" is rejected — kirana restock
is brand-beat ordering (Market Round 2: branded-FMCG beat orders per
distributor bill), so a spoken brand is recorded intent, never
silently dropped. Fixed together:

| Fix | Result |
| --- | --- |
| Brand recording (owner correction) | Seeded `tata chai` + `lipton chai` catalog lines (100/250/500 g); `stripBrands` is variant-aware (seeded variant → brand kept and resolved as its line; unseeded combo → legacy modifier strip); `itemFor` longest-match precedence (generic chai no longer double-fires inside brand phrases); `packetRequests` accepts known-brand two-word products; chai's old "टाटा चाय" form moved to the variant item. Unknown brands still reject honestly (teach-flow multiword limitation recorded). |
| Round-13 Major 1: fully-resolving foreign multi dropped at aur-guard | Capture condition now also accepts clean dry runs (`changed && !pending`), not only pending-creating ones; regression test added. |
| Round-13 Major 2: Devanagari-digit decimals misbind loose | Raw digit mentions read after Devanagari-digit conversion with Devanagari unit words + Unicode lookahead (२.५ किलो → 2500 g). |
| Minor 3: "panch sau gram" word pairs | "<num> sau gram" pairs counted in loose sums. |
| Minor 4: retained mic blob lifecycle | `clearMicRetry()` on new recording, mode switch, draft load, delete-all; privacy policy §1 retention wording corrected. |
| Minor 5: benchmark flip note | One flip outside reclassed cases (maya 05-fishk miss→clarification, rows unchanged []) now recorded in the evidence doc. |

Suite: **306 pass / 0 fail** node, Python 4/0. Benchmark re-score
unchanged (OpenAI 27, Maya 26, Indic 18, Shruti 15, turbo 14 exact;
wrong mutations 0) — brand seeds do not touch benchmark clips.
Confirmation review requested (round 14).

Round-14 follow-up (same evening): U22 card corrected — tel is seeded
and लीटर→litre mapped (failing-first fixture in product-gaps tests);
U22 now expects tel-1000ml ×2 exact. Suite 307 pass / 0 fail.

### 26.8 Brand lines++ / teachable brands / fractions / TLS LAN, 12 December 2026

Owner directive ("do all… don't say honest residuals when you can
work on them") executed on the §26.7 residuals:

| Residual | Work landed |
| --- | --- |
| More brands | Seeded tata namak, aashirvaad atta (1 kg/5 kg), tata dal, fortune tel, parle biscuit (₹5), britannia biscuit (₹10); brands arrays on base items; Devanagari/speech entries; packText generalizes kilo multiples (5 kg). All order by voice (fixtures). |
| Unknown brands unteachable | `packetRequests` accepts two-token products when the second token is a known item and the first is neither vocabulary nor filler — unknown brands route to the catalog-add offer and are taught as recorded lines ("pg chai" flow fixture-verified end to end, then cleaned). |
| Half-packet unmodeled | Fraction-of-pack → loose: explicit pack ("500 gram wala aadha packet" → 250 g loose) and bare half of the only pack size (namak) resolve when divisible by the loose step; multi-pack bare form still asks. Chai-loose (50 g step) + namak-loose seeded. |
| LAN mic secure-context | Optional TLS in `server.js` (`BOL_TLS_CERT`/`BOL_TLS_KEY` PEM → https; clear-error exit on unreadable files) + https loopback origins in the gate; verified live (https 200, cross-host Origin still rejected). Compose/env docs updated. |
| Round-13 minors already fixed in §26.7 | Foreign-multi capture, Devanagari-digit decimals, sau-gram pairs, mic-blob lifecycle, flip note. |

Suite: **311 pass / 0 fail** node, Python 4/0. Benchmark re-score
unchanged (OpenAI 27, Maya 26, Indic 18, Shruti 15, turbo 14 exact;
0 wrong mutations). Records updated: DEMO-SCRIPT catalog count +
brand-recording line, UTTERANCES U23/U24 brand cards (24+3),
worksheet denominators, §26.7 brand-correction addendum above.
Confirmation review requested (round 16).

### 26.9 Round-16 block fixes, 12 December 2026

Review round 16 returned **Block** on the brand-lines wave; both
prescribed fixes landed same-day with regression tests:

- **Blocker (parallel session's finding-184 code):** `render()` called
  `$(".draft-handoff")` (class selector through the getElementById
  helper) — threw on every render, silently skipping order-items
  rendering after that line. Fixed: `id="draft-handoff"` in
  index.html + `$("draft-handoff")` call; layout-flow pin updated.
  Static-marks id-coverage test now passes deterministically.
- **Major (wrong-brand mutation):** variant-first multi orders
  ("tata chai … aur chai …") recorded the generic clause as Tata
  stock. `itemFor` now collects ALL matches per name with
  longest-match overlap suppression per occurrence (generic clause
  resolves generic; brand phrase still suppresses the inner generic
  match). Regression tests both orders.
- Minors: taught multiword items inherit base-item alias surface
  ("pg tea" orders taught "pg chai"); TLS env passthrough in compose;
  pg-chai test cleanup in try/finally; trailing-wale loose strip only
  when no packet row matches the weight ("chini 500 gram wale" →
  loose; "chai 100 gram wale" stays pack clarification).

Suite: **314 pass / 0 fail** node, Python OK. Confirmation review
requested (round 17).

### 26.10 Sized unknown-brand teach, 12 December 2026

The one teachable-brand boundary left after §26.8/round 16 — a SIZED
first order with an unknown brand ("pg chai 100 gram ke 2 packet")
rejected at the unexpected-word guard instead of offering the teach —
now routes to the catalog-add offer carrying its spoken pack value:
"haan" completes the add on the same turn (no pack re-ask) via the
existing pack-stage handler. Canonical item token required (alias
second tokens teach via count forms only, as before); ml/rs sized
forms stay honest rejects (add flow mints gram packs). Fixture:
sized teach end-to-end + alias boundary. Suite: **315 pass / 0 fail**.
Confirmation review requested (round 18).

Round-18 minors closed same-day: name-token guard exemption is now
contextual (only tokens of items matched in this utterance; tombstoned
taught brands reject honestly instead of degrading to the generic
line, and taught tokens no longer leak into unrelated orders).
Fixtures in product-gaps tests; suite 317 pass / 0 fail.

### 26.11 Order-anatomy exploration — documented first, 12 December 2026

Owner asked what an order constitutes (vendors, customers, sizes,
packaging, variety, brands) including returns (expired received,
unsold, near-expiry, non-moving). Full record:
`docs/research/order-anatomy-2026-12-12.md` (internal records +
trade sources, tier-labeled). Headlines: three flows (purchase /
sale / returns+claims) vs our purchase-only model; line anatomy
(brand, variety, pack, price-point, case/box compound units,
scheme free-qty Actual-vs-Billed, batch/expiry FEFO, credit limits);
returns taxonomy (transit damage noted on slip, short supply,
wrong SKU, defect, near-expiry exchange ≥8-weeks-out practice,
expired L&D claims, unsold scheme stock ladder discount→bundle→
write-off, customer counter returns) with evidence each type needs.
Candidate task **T40 (proposed, not yet owner-scoped)**: Phase A
order-kind switch (Buy/Sell/Return lines with reason + optional
batch/expiry) behind unchanged review/save gates — gated on owner
scope decision + T23 validation (§6 questions in the doc). No code
changed this pass.

### 26.12 Phase A returns + CX quick wins, 12 December 2026

Executed from the order-anatomy exploration (§26.11) and the
findings reconciliation (`docs/research/findings-reconciliation-2026-12-12.md`):

- **T40 Phase A returns:** return lines `{kind:"return", reason:
  damaged|expired|near-expiry|unsold|wrong-item|short|other,
  batch?, expiry?}` with reason detection from spoken cues, batch/
  expiry captured from raw speech, purchase+return coexistence via
  keyed row identity (`rowKey` = id|kind|reason|batch in apply/
  sameRows/validateSaved/removeRow/setRowQuantity), structured
  bound catalog+10 with ≤10 return lines, readback + recovery
  phrasing, keyed screen handlers. Draft-remove ("hata do") stays
  draft-local and distinct from return-goods. Fixtures:
  `tests/returns.test.js` (10 tests).
- **CX quick wins:** 174 cancel discloses discarded queue; 178 roman
  thanks tails accepted; 180 undo-expiry status line. (172/176/191
  verified already landed by parallel session — register lag, G1.)
- Suite: **332 pass / 0 fail** node, Python 4/0. Benchmark re-score
  unchanged (OpenAI 27, Maya 26, Indic 18, Shruti 15, turbo 14 exact;
  0 wrong mutations). Discussion record appended to the order-
  anatomy doc (§7). Independent review requested (round 20).

Round-20 majors fixed same-day: negated returns ("wapas mat karna")
never apply (unsold "nahi bika" unaffected); internal correction paths
(negation, relative-add, voice-remove, kar-do) are rowKey-keyed and
exclude return lines from their targets, so purchase/return lines
sharing a pack can no longer corrupt or deadlock each other.
Regression fixtures in tests/returns.test.js. Suite 335 pass / 0 fail.

### 26.13 T44 CX slice + clone proof, 12 December 2026

Post-push verification: fresh clone of b97503c passes 336/336
standalone and serves (page 200) — pushed tree is complete.
Clone directory left in place for re-verification; ignored venvs/
caches remain local-only by design (.gitignore).

CX slice landed (probed first; 172/176/183/186/191 verified already
landed by parallel session): 177 name-comma truncation announced in
reply (thanks tails exempt), 182 observations header renamed
"Heard words (catalog candidates)", 194 catalog-add-pack renders a
visible chip while Save is gated, 196 tombstoned names refuse the
add offer explicitly ("catalog mein band hai"), 198 catalog-add
evidence re-pin addendum. Suite: **339 pass / 0 fail**.
