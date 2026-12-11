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
| 44 | A spoken reply blocks new input for `max(12 s, 220 ms × characters)` with no stop control. A long reply at a busy counter locks the screen. | Tier 1 code, Tier 4 observed waits | Open |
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
