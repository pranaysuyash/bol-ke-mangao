# Deterministic / probabilistic / generative map — 12 December 2026

Owner request: evaluate and explore the deterministic, probabilistic and
generative opportunities — what exists, what could exist, document all.

Status: read-only exploration. Every inventory claim is Tier 1 static
inspection of the current tree (HEAD `bac3a4a`, dirty working tree) with
`file:line`; benchmark and runtime claims cite recorded evidence (backlog
§12–§15, `docs/evidence/asr-benchmark-2026-12-12.md`,
`docs/reviews/research-market-councils-2026-12-12.md`), not new measurement.
The ordered work list stays `../docs/AUDIT_BACKLOG.md`; this map extends the
frontier rows of `EXPLORATION_MAP.md` for the three-class question. New
register row from this pass: **167**.

## 1. The one-pipeline view

| Stage | Deterministic today | Probabilistic today | Generative today |
| --- | --- | --- | --- |
| Capture | Mic start/stop, capture guard, 29 s limit, level meter display (`app.js:1096-1254`) | which sound the mic hears | — |
| Transcribe | Engine choice, retry, review gating (`voice-errors.js`; `app.js:277-316`) | Shruti local, OpenAI on-empty fallback, browser recogniser (`asr/service.py:47-83`, `transcription.py:24-34`) | the neural recognisers themselves |
| Understand | Entire parser: normalize, word maps, pack/quantity regexes, pendings, save gate (`engine.js`) | — | none, by design (hybrid row, exploration map) |
| Mutate | `apply()` upsert, atomic change lists, validate-all-then-apply (`engine.js:613-621, 543-563`) | — | none; LLM mutation layer explicitly rejected |
| Persist | Snapshot compare, Web Locks, device copies, two-key rollback (`restock-storage.js`, `customer-orders.js`, `device-copy.js`, `copy-sync.js`, `app.js:907-931`) | — | — |
| Reply | All reply text: templates + data slots, all-or-nothing speech map (`speech-text.js`) | playback timing, watchdogs (`app.js:418-529`) | tiny-voca local Hindi synthesis (`asr/service.py:175-204`) |
| Guards | Rate cap, Origin check, CSP, loopback bind, budget ledger (`server.js:102-148`, `transcription.py:4-21`) | — | — |

**Structural fact:** every decision the app *acts on* is deterministic.
Probability is confined to perception — audio in (three transcription
engines) and audio out (neural synthesis). No generative model touches
intent, mutation, storage, or reply text. This is recorded architecture, not
an accident: the zero-wrong-mutation invariant is the benchmark's ship gate
(§12; 0 wrong mutations across all 50 synthetic clips), and OD-K sub-decision
(a) fixed capture-and-confirm so a misheard word can never become a phantom
SKU (`docs/AUDIT_BACKLOG.md` §17.1).

## 2. Deterministic inventory (what exists)

- **normalize** (`engine.js:96-113`): lowercase, NFC, Devanagari digit fold,
  longest-first Devanagari→Roman word map (`engine.js:36-85`), then fixed
  spelling repairs (`tín→tin`, `vali→wali`, `saugram→sau gram`, `chaay`,
  `paket`, `liko`; `engine.js:103-109`). These repairs are code, not data —
  each one patches an observed ASR misspelling by hand (see node D2).
- **Vocabulary surfaces** (each must stay in sync; two are test-guarded):
  catalog rows (`engine.js:1-5`), `itemSynonyms` (`engine.js:123-126`,
  finding 69), `allowedWords` (`engine.js:151-154`), number words
  (`engine.js:6-35`; dead `बीस` entry, finding 165), save words
  (`engine.js:447`), fillers/openers (`engine.js:342`), readback-request
  regex (`engine.js:475`), voice navigation and customer select
  (`voice-errors.js`), customer name/note markers (`customer-orders.js:4-36`),
  and the cloud-transcription **prompt** (`asr/service.py:73`) — the last one
  has no guard and goes stale under runtime catalog growth (new finding 167).
- **Parsing**: packet-clause classifier (`engine.js:136-150`), pack regex
  including the `aadha kilo`→500 qualifier (`engine.js:162-180`, R4),
  quantity scanner with boundary logic (`engine.js:181-218`), atomic
  multi-product via validate-all-then-apply (`engine.js:223-236, 543-563`).
- **Executor/state**: `apply()` upsert-by-id (`engine.js:613-621`), the two
  pendings — choose-pack (with relative `chhoti/badi` answers) and
  missing-quantity (`engine.js:380-445`), save gate with all-words check
  (`engine.js:447-472`), `haan` gate (`engine.js:477-481`), safe-reject
  replies that always end in an active ask (finding 156) and carry
  "Koi badlav nahi hua".
- **Badge/trust**: `sameRows`/`recordMatches` content comparison
  (`engine.js:273-296`), one `withRows()` gate for changed/needsReadback/saved
  (`engine.js:302-313`), `validateSaved` id-binding (`engine.js:647-672`),
  screen corrections follow the spoken rule (`setRowQuantity`,
  `engine.js:636-643`).
- **Storage/coordination**: snapshot-compare writes (`restock-storage.js`),
  per-record customer store with legacy migration (`customer-orders.js`),
  whole-record device copies cloned at the boundary (`device-copy.js`),
  pure cross-tab decisions (`copy-sync.js` `storageRefreshPlan`), one draft
  lock (`draft-lock.js`), user-carried export/import with two-key rollback
  (`customer-orders.js:78-91`, `app.js:907-931`), in-memory 10 s undo.
- **Reply generation**: every string is template + data slots (finding 79/85);
  `toHindiSpeech` is all-or-nothing — one unmapped word sends the whole
  message to the browser voice (finding 74; split decision pending T6);
  `languageMark` derives `lang` attributes from the same map
  (`speech-text.js`).
- **Guards**: rolling per-route request cap with measured default
  (`server.js:102-123`), same-origin Origin check (`server.js:140-148`),
  CSP/no-frame/mic-only headers (`server.js:28-35`), loopback default bind
  (`server.js:87-89`), integer-microdollar cloud budget reservation under
  `BEGIN IMMEDIATE` (`asr/transcription.py:4-21`), RMS energy gate and 30 s /
  8 MB caps (`asr/service.py:130-153`), single-concurrency semaphores for
  transcribe and speak (`asr/service.py:22-23`).

## 3. Probabilistic inventory (what exists)

- **Recognition chain**: local Shruti binary via subprocess
  (`asr/service.py:47-63`) → OpenAI `gpt-transcribe` **only when the local
  transcript is empty** and the ledger permits (`transcription.py:24-34`) →
  browser recogniser when the service is unreachable (`app.js:1185-1254`) →
  typed field. The chain decision itself is deterministic
  (`chooseRecognitionEngine`, `voice-errors.js`).
- **Recorded evidence (synthetic; humans still unmeasured, finding 28/T22)**:
  clean-set exact — Maya 12/12, OpenAI 11/12, Shruti 7/12; Fish stress set —
  OpenAI 6/8, Maya 3/8, Shruti 0/8 supported exact with 0 wrong mutations
  everywhere (§12). Noise SNR ladder: both engines perfect ≥ +10 dB, cliff at
  +5 dB (Maya 2/5, Shruti 0/5), noise-only controls safe-reject (T21 Exp2).
  Maya on MPS: warm RTF 0.09–0.30, 3.94 s load, ≈5.1 GiB RSS; Shruti RTF
  0.01–0.03 (T21 Exp1). Whisper-base eliminated — its transcripts in
  `research/bench-2026-12-12/transcripts.json` come back in Urdu-Arabic
  script the normalizer cannot see (also §12: 0/12, "gibberish").
- **Known chain gaps (registered)**: escalation fires on *empty*, not
  *useless* — a garbled-but-nonempty local transcript wins and forces retype
  loops (finding 116, T10); no endpointing/VAD, AEC/NS unspecified
  (finding 115, T9); no partial transcripts (finding 117); browser-engine
  measurement on the target phone (exploration map row).
- **Synthesis out**: tiny-voca Hindi Q8 via pinned GGUF binary with
  deterministic `normalize_hi` preprocessing (`asr/service.py:185-188`),
  browser `speechSynthesis` fallback, two-phase synthesis/playback watchdogs
  (finding 118 fix), stop control keeping the readback honest (finding 44).
  Voice quality is provisionally integrated, human-listening open (T6, OD-E;
  `TTS_REFERENCES_AND_EVALUATION.md` records tiny-voca/Kokoro/Piper matched
  samples, one listener ranking Piper > tiny-voca > Kokoro, and unresolved
  Piper licensing).

## 4. Generative inventory (what exists)

- **In the shipped path**: exactly one generative model — tiny-voca TTS,
  producing audio from deterministic template text. It can mispronounce but
  cannot change what the draft says.
- **In intent/mutation**: nothing, deliberately. The hybrid-LLM question is
  a ranked research node (Research Council item 6) under a fixed contract:
  parsers may only *propose* Ops (`set`/`adjust`/`remove`/`set-negated`);
  one `applyOps` executor validates everything; span-grounding +
  coverage validation; shadow-only until it beats extended rules with zero
  wrong mutations on held-out suites; any applied wrong mutation keeps the
  LLM offline permanently (`docs/reviews/research-market-councils-2026-12-12.md`).
- **Planned deterministic-capture flows** (OD-K): the active catalog-add flow
  (T30), observations inbox (T31), noted customer rows (T33) — growth comes
  from observed speech confirmed by the shopkeeper, not from generation.

## 5. Frontier nodes

Statuses follow `EXPLORATION_DOCTRINE.md` §37. Existing registered work is
connected, not duplicated.

### Deterministic

- **D1 — Parser conformance/fuzz harness** (Mapped, enabling). The map's
  open falsifier "complete mutation testing" and the grammar agenda (T19/T26,
  T32's migration) all need the same missing primitive: a deterministic
  generator that mutates fixture sentences (token deletion/transposition,
  filler injection, synonym substitution, Devanagari/Roman mixing, clause
  splits) and asserts the invariant family — atomicity, no partial apply,
  pending preservation, "Koi badlav nahi hua" on every reject, zero wrong
  mutations. Fixture tests cover curated cases; no generator exists in
  `tests/`. Enables: every grammar step's S3-grade acceptance; regression
  net for schema-v2 migration (byte-identical behavior claim, T32).
  Falsifier: any generator-found wrong mutation or crash on the current
  engine. Handoff: T26/T32 acceptance criteria.
- **D2 — Data-driven normalize repairs** (Seed). Today's spelling repairs
  are code lines (`engine.js:103-109`); each new observed misspelling needs
  an edit with no data path. Schema v2 (T32) carries per-item input aliases
  and Devanagari forms; the same store can carry non-catalog token repairs
  as data, keeping finding-85's guard property (unknown words still reject)
  since repairs are exact-token rewrites. Depends on T32 + T5 corpus
  observations (repair candidates must be observed, not guessed — same
  discipline as OD-A). Handoff: T32 schema fields; T5 verbatim corpus.
- **D3 — Session-local reference resolution** (Seed, T5-gated). Council B2's
  usage day says morning speech is delta speech ("chhoti wali 2 kar do"
  family). An anaphora sub-case — "wahi wala", "pehle wala" against the last
  pending/row — is deterministic (a bounded in-session reference table) and
  distinct from OD-J's off-limits persisted delete (finding 130 pins mode
  nav already). Nobody has observed the shopkeeper saying it. Falsifier: T5
  corpus contains no reference-bearing correction turns → drop.

### Probabilistic

- **P1 — Endpointing/VAD, P2 — partial transcripts, P3-noise ladder,
  P4 — browser-on-phone measurement** (all registered; connect, don't
  duplicate): findings 115/117, T21 Exp2, exploration-map row. The Research
  Council's offline VAD simulation (Silero ONNX ≈2 MB or energy threshold;
  pass = 0 truncated mid-command pauses in ≥60 utterances) gates T9.
- **P5 — Confidence-ordered review** (Seed). Only legitimate use under the
  zero-wrong-mutation philosophy: never auto-apply; order the review effort
  (which turn most needs a careful read, or when to add the one-tap
  escalation of T10). Shruti emits text only; OpenAI/Whisper/Maya pipelines
  can emit scores. Falsifier (computable offline once a confidence-bearing
  engine runs in the bench): confidence does not separate parse-success from
  parse-failure on existing bench transcripts better than the empty/garbled
  signal already used. Gated behind OD-G/T10; nothing to build before that.

### Generative

- **G1 — Hybrid LLM intent proposer, shadow-only** (registered, Research
  Council item 6; connect). Contract recorded above; ranking puts it after
  Maya ablation, noise screening, human T4, VAD simulation, SraVaani/Sarvam
  trials — information-per-GB-hour order.
- **G2 — Alias induction from the observations inbox** (Mapped; new). T31's
  inbox stores parsed shop-item word candidates (never names/notes,
  bounded, Delete-all-cleared, disclosed). The unmapped consumer between
  T31 and T32: an *offline* step (agent-side, not in-app) that clusters
  inbox candidates and proposes alias rows — e.g. `cheeni/shakkar/sugar`
  variants, brand tokens per finding 166 — which the shopkeeper confirms
  through the existing catalog-add confirm machinery (T30). Generation stays
  out of the app; the app stays deterministic; growth gets its evidence
  loop. Depends on T31 + T32; consent/disclosure already specified in §17.1.
  Falsifier: inbox candidates too sparse to cluster after a real usage
  window → drop or widen capture.
- **G3 — Generative reply phrasing** (Rejected, evidence-backed). Reply
  strings are trust-bearing: no-send guarantees, "an ask must never promise
  a flow that does not exist" (finding 156 rule), the finding-80
  voice-coverage rule, and the all-or-nothing speech map. Free-form
  phrasing would need per-string guard tests that generation makes
  unbounded. Templates + slots are the correct terminal state for this
  product's trust story. Revisit trigger: none foreseen while replies carry
  consent/no-send wording.
- **G4 — Own ASR fine-tune / LLM mutation layer / streaming ASR / outbound
  call agent / model zoo** (Rejected, Research Council AI-strategy seat;
  connect). Reasons recorded there: no moat (both local models Apache-2.0),
  cost-to-serve vs the unvalidated ₹100 hypothesis (full-cloud ≈ $2.03 vs
  hybrid-at-25% ≈ $0.51 vs on-device ≈ $0 per shop-month), structured
  outputs guarantee shape not values. The only accumulable assets named:
  a consented outcome-labelled corpus (needs an explicit opt-in policy
  change) and per-distributor pack/language mappings.
- **G5 — Wake word / continuous listening** (Seed, Deferred). Hands-free
  today means push-to-talk plus nav phrases; nobody has measured the
  push-to-talk friction itself. Why-not hypotheses: battery, false triggers
  at a noisy counter, destructive-verb exposure (OD-J keeps delete
  button-only for exactly this reason), phone-stand realism. Gated on T4/T5
  showing stop-button friction is the binding constraint. Do not build
  before that.

## 6. Ledgers

**Negative space (meaningful absences):**

| Missing thing | Where expected | Why interesting | Candidate explanation |
| --- | --- | --- | --- |
| Speaker-role provenance | Customer counter moments (Council B2 evening-peak capture) | Customer names are spoken aloud by customers; the app never speaks a name back (all spoken replies are name-free templates — Tier 1 check of `engine.js` reply strings) and stores names screen-only | Likely deliberate privacy posture; worth one explicit line in the privacy policy when T5 documents the practice |
| Confidence surface | Anywhere in transcription | The app reviews *everything*; a confidence signal has only one compatible use (P5 ordering) | Shruti (the primary) cannot emit one; the review-always philosophy may make it permanently low-value |
| Audio-derived model improvement | The moat discussion (Council A) | Zero audio retention (non-negotiable) means no fine-tuning loop without an explicit opt-in policy change | The consented-corpus asset is a policy decision, not an engineering one |
| Per-sentence voice split | Finding 74 | Whole-message fallback to the browser voice on one unknown word is all-or-nothing | Decision deliberately parked on T6 listener evidence |

**Rejected directions (durable, with rationale):** G3, G4 above; also
IndicConformer now (2.56 GB vs ~120 MB free disk, gated, successor on card),
Whisper-large-v3-turbo script-drift claim — **downgraded 12 Dec 2026**:
no primary run record located (repo/ZCode/opencode searched); the
pool-2 mlx-whisper run (evidence doc, same date) emitted Devanagari on
53/53 clips with `language="hi"` and auto-detected Hindi without a hint
(3-clip probe),
scoring 10/50 exact — weak on Fish voices, not script-drift. It stays
out on accuracy evidence, not on the drift claim. Wholesale
cloud-primary (cost equation), data monetisation and
ads (Market Council, outright). Each keeps its revisit trigger in the cited
council record.

**Assumption ledger:**

| Assumption | Load-bearing for | Risk if false | Falsifier |
| --- | --- | --- | --- |
| Catalog is static | Cloud prompt correctness (167), pack regex forms, allowedWords | Runtime growth breaks the prompt silently and misses pack wordings | T30/T32 landing without the prompt line |
| One speaker per utterance | Turn model, pendings | Interruptions strand pendings (Council B2 peak-hour fragility) | T5 observation of interrupted turns |
| ASR failure mode is wrong words, not silence | Empty-only escalation | Garbled-but-nonempty transcripts win (already observed as finding 116) | T22 human counts |
| Synthetic results transfer to counters | All §12/§21 numbers | They do not — that is why T22/T5 exist | Human phase |

## 7. Completeness statement

**Covered:** all six pipeline stages inventoried at Tier 1 with file:line;
the three classes separated per stage; recorded synthetic evidence cited
(benchmark, SNR ladder, Maya latency, TTS samples); registered work
connected rather than duplicated (T4/T9/T10/T19/T21/T22/T26/T30–T33, hybrid
shadow, engine-promotion rule, OD-A/OD-G/OD-J/OD-K); negative space,
rejections, and assumptions ledgered; one new register row filed (167).

**Not covered:** live human speech behavior (T22), shopkeeper vocabulary
reality (T5/T23), browser recogniser on the target phone, any new runtime
measurement (out of scope for this pass — no probe was run; the survey is
static plus recorded evidence), and non-Hindi language expansion (no owner
direction exists).

**High-value unknowns:** does human-T4 exact-rate ordering match the
synthetic ordering (Maya > OpenAI > Shruti)? — decides OD-G. Does the T5
corpus confirm delta/anaphora speech (D3) and brand forms (finding 166
remediation)? Does inbox density support alias induction (G2)?

**Potential blind spots:** terminology anchoring — "deterministic" here
means rule-based code, while the TTS is stochastic at the sample level
(treated as perception, not decision); if the owner's interest was ML-model
opportunities inside the parser specifically, G1's shadow harness is the
only in-scope candidate and everything else in that direction is rejected
on the record.

**Next handoffs:** owner picks which frontier node becomes a backlog task
(D1 is the cheapest enabling one and needs no evidence gate; D2/167 ride
T32; G2 rides T31; P5 and G5 need T22/T5 first). No code changed in this
pass; the suite is untouched.

## 8. Currency update — 12 December 2026 (evening, fifth-pass reconciliation)

Appended, not rewritten, per the documentation doctrine: the sections above
are the exploration-time snapshot; this section records what the same-evening
execution sessions (T32/T30/T31/166 landings, backlog §19.2–§23) changed
under it, and what the reconciliation (`docs/AUDIT_BACKLOG.md` §23) did
about it.

**Inventory corrections (sections 1–4 above):**
- The catalog is no longer an inline flat array: the authored source is
  `public/catalog.js` (grouped items — name, aliases, brands, Devanagari
  forms, provenance, packs; tombstones; `addCatalogItem()`), with the flat
  `catalog` derived from it. `itemSynonyms` is now derived
  (`engine.js:147`). Seed provenance marks date to 30 November 2026.
- Finding 167's trigger condition is **live**: T30's add flow plus
  `catalog-storage.js` persistence mean runtime SKUs exist while the
  cloud prompt (`asr/service.py:73`) stays frozen at "chai or chini".

**Node status changes (section 5):**
- **167** — narrowed; executable home minted as **T37** (catalog-derived or
  explicitly catalog-independent prompt, pin test, service-rebuild receipt).
- **D1** — minted as **T38** (conformance/fuzz harness; S3-style red-under-
  mutation acceptance; no evidence gate).
- **G2** — prerequisite live (T31 inbox landed); minted as **T39**, gated on
  a real usage window; offline, human-confirmed, deterministic in-app.
- **D2** — narrowed: per-item aliases/brands/Devanagari forms are now data
  (T32), and `salt → namak` joined the normalize chain as code (§19.2) —
  the repair-accumulation pattern continues on the non-catalog side. No
  task until a corpus shows the weight.
- **New finding 168** (§2.16) — runtime SKUs have no output-vocabulary
  guarantee; the finding-80 rule is unenforceable at runtime by
  construction and the finding-74 all-or-nothing fallback demotes every
  reply naming an unmapped added SKU, including the add-flow asks. This is
  the deterministic↔generative seam the map predicted would matter (reply
  text must stay deterministic) now failing for *grown* vocabulary.
- **D3, P5, G5** — unchanged seeds/deferred; gates (T5, OD-G/T10, T4/T5)
  untouched by the landings. P1–P4, G1, G4 unchanged.

**Totals pointer:** canonical register state after this pass is backlog
§23.3 — findings 1–168, 117 closed, 51 open. Implementation remains
unauthorized; T37/T38/T39 are registered and unclaimed.

## 9. Execution status — same evening (under the owner's execution directive)

The frontier moved from mapped to executed within hours; this section
records the outcome against the node list above (§8 remains the
currency-of-exploration record; backlog §24–§25 own the evidence).

- **167 / T37 — Done.** The parallel session landed the
  catalog-independent `TRANSCRIPTION_PROMPT` (option "explicitly
  catalog-independent" — the elimination the map's SYS-1 reasoning
  preferred over synchronization); this pass strengthened the canonical
  Python pin (prompt-literal extraction + SKU/synonym word-list) and
  retired its duplicate Node pin. Owed: the service-rebuild receipt.
- **168 — Done, OD-L option (a).** Runtime vocabulary now speaks from the
  schema: `spokenCatalogWords()` (catalog.js) → `toHindiSpeech(text,
  extra)` (speech-text.js, static-curated priority) → wired at all three
  reply-path call sites (app.js). The seam the map predicted ("reply text
  must stay deterministic") is closed for grown vocabulary; the honest
  browser-voice demotion remains only for items with no captured form.
  S2 on all three units; OD-L resolved by agent judgment under the
  directive, owner-overridable, (b)/(c) preserved.
- **D1 / T38 — Done, extended.** The parallel session's
  `parser-fuzz.test.js` is canonical; this pass salvaged in its unique
  invariants (changed⇒diff, guarantee⇒no-change, pending-stage row
  granularity — finding 159's property — and an always-on facade
  detector) and retired its duplicate. Zero engine violations under the
  extended battery; their live-mutation S3 stands.
- **D2** — narrowed further: `salt → namak` joined the normalize chain as
  code (§19.2) while aliases/brands/Devanagari forms are data; the
  non-catalog repair accumulation continues. Still no task until a corpus
  shows the weight.
- **G2 / T39** — prerequisite live (T31 inbox landed), still gated on a
  real usage window. **D3, P5, G5** — unchanged seeds with triggers.
- **Canonical totals now:** backlog §26 — findings 1–168, **120 closed,
  48 open**; suite point-in-time 244/0 node, 4/0 Python. T33 (noted rows)
  landed the same evening under OD-K sub-decision B, owner-resolved "now":
  the deterministic→customer-capture seam the map described is closed end to
  end — out-of-catalog customer asks survive as noted rows (deterministic
  capture-confirm, never a generative shortcut).
