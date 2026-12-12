# Comprehensive findings reconciliation — 12 December 2026 (evening)

Scope: entire body of work on this tree to date (findings 1–198,
councils, benchmarks, today's execution batches). Method: register
§2 + chronicles (§17–§26) reconciled against live code probes and
suite state (318 pass at inventory time). **Register-lag warning:**
several §2 State cells lag their chronicle closures (129, 135, 155,
157, 167, 168 and others verified closed in code — see §26a hygiene
pass). Where register and probe disagree, the probe wins and the lag
is itself finding G1 below. Totals are therefore stated as ranges
with the reconciliation basis shown, not as a single brittle number.

Baseline: HEAD `bac3a4a`, dirty tree (both sessions), suite 318/0
node + 4/0 Python at inventory time; nothing committed/pushed.

## A. Explicit findings — current open set (verified)

**Closed & verified in code (chronicle + probe):** 1–109 substantially
closed per §17.4/§23.3 derivations; 110–168 closed except the open
exceptions below (118–120 closed/48-open derivation at §26, then
129/135 hygiene closures, then today's closures: 125 narrowed
(grammar), 167 receipt, brand-recording correction superseding
166's option (a) premise).

**Genuinely open, pre-169 (register §2 + §17.1, probe-checked):**

| ID | Finding (short) | State |
| --- | --- | --- |
| 11 | Archive/deck/demo drift apart | Open — freeze-linked (T3) |
| 26 | Two-tab overwrite residual | Open (residual) — Web Locks coordinate current tabs |
| 60 | Pitch PDF is 30 Nov eight-slide file | Open — LibreOffice machine needed |
| 115/117 | No endpointing / no interim transcript | Open — T9, gated on T22 thresholds |
| 131 | §10.2 row-2/demo boundary staleness | Partly — freeze re-pin owed (T3) |
| 155 | Catalog representation mismatch (supplier-sliced baskets) | Open — narrows with seeds; T27/T11 data still owed |
| 156 | Reject dead-ends | Partly — remainders in 173/175 |
| 159 | Foreign order during pending | Partly — queue half landed (T30 line), wording+queue now complete for singles; multi capture fixed round 13 |

**CX arc open set (169–198, parallel session, probe-verified today):**

| ID | Item | Verified state today |
| --- | --- | --- |
| 169 | Headless-Chrome voice fallback gates handlers | Fixture note (mitigated in fixtures) |
| 170 | Choose-pack clarity package (bare fragment ask, confirm inconsistency, no restatement, no on-screen cancel) | **Open** |
| 171 | *(not in register parse — no row found; coverage gap G2)* | Unknown |
| 172 | Help reply unmapped | **Already fixed** (parallel session; probe: maps clean) — register lag |
| 173 | T29 dead ends / false ask (multi-unsupported) | Open |
| 174 | Cancel silently discards queued foreign order | **Open → fixed this pass** |
| 175 | Out-of-catalog during pending: plain reject | Open (pairs 173) |
| 176 | Bare-"not" junk notes | **Already fixed** (guard in customer-orders.js; probe null) — register lag |
| 177 | Name comma-truncation silent | Open |
| 178 | Roman thanks tail rejected | **Open → fixed this pass** |
| 179 | Count wording zero-lead / dual bars | Open |
| 180 | Undo expiry silent | **Open → fixed this pass** |
| 181 | Noted-row scan ambiguity | Open |
| 182 | "Noted" triple-duty naming | Open |
| 183 | Privacy paragraph outside disclosure | Open |
| 184 | `.draft-handoff` visibility gate | **Landed** (parallel code; id defect fixed round 16) |
| 185 | Delete-this-order placement | Open |
| 186 | Offline provider essay | Open |
| 187 | Footer banner above tabs at 390px | Open |
| 188 | Status-bar duplication | Open |
| 189 | Focus drops to body after row edits | **Landed** (`tabindex="-1"` ×3 this pass; capture/restore helpers pre-exist) |
| 191 | Storage-error roles missing | **Already fixed** (all three carry role=alert) — register lag |
| 192 | Devanagari runtime names bypass languageMark | Open |
| 193 | Contrast token drift (~10 ad-hoc hexes) | Open |
| 194 | catalog-add-pack renders no chip | Open |
| 195 | Mode-switch rule inconsistency | Open |
| 196 | Tombstoned-name voice-add dead-end | Open |
| 197 | Voice navigation silent | Open |
| 198 | Catalog-add evidence false-as-written | Open — P0 docs re-pin |

## B. Implicit / inferred findings (from today's work)

| ID | Finding | Basis | Strength |
| --- | --- | --- | --- |
| I1 | Returns/claims flow unmodeled (order-anatomy §4) | Owner prompt + trade sources | Strong (external taxonomy consistent) |
| I2 | Case/box compound units unmodeled | Trade sources (Tally compound units) | Strong externally; local speech forms unprobed |
| I3 | Scheme free-qty unrecorded (Actual vs Billed) | Trade sources | Strong externally |
| I4 | Batch/expiry absent → returns impossible to evidence | Order-anatomy §4 | Strong (every return type needs batch/invoice) |
| I5 | Customer khata/credit absent (name+note only) | Trade sources + customer-mode scope | Strong externally; local practice unprobed (T23) |
| I6 | Row identity = catalog id assumed unique — stressed by returns (purchase+return same SKU must coexist) | Code inspection (apply merges by id) | Confirmed in code |

## C. Newly discovered (this pass)

| ID | Item | Evidence |
| --- | --- | --- |
| N1 | Register lag: §2 State cells for 129/135/155/157/167/168 contradict chronicle closures (probes: 167 receipt closed, 157/T33 landed, 129 guard exists, 135 extracted fn exists) | Live probes + §26a |
| N2 | 172/176/191 landed by parallel session while register still Open | Probes above |
| N3 | Finding 190/171 absent from register parse — numbering gaps or unparsed rows | Parser count 184 distinct IDs ≤198 |
| N4 | `chai-loose` seed initially broke missing-quantity semantics (loose branch swallowed pack mentions) — fixed by explicit-mention rule | Pending-fuzz regression, round 13 test |
| N5 | Brand premise reversal (166 option (a) → recorded brand lines) | Owner correction + rounds 14–19 |

## D. Architectural / systemic

| ID | Underlying problem | Related | Recommendation | Trade-offs |
| --- | --- | --- | --- | --- |
| D1 | Row identity conflates catalog identity with draft-line identity (apply/validate/remove all key on catalog id) | I6, T40 | Key rows by (id, kind, reason, batch); validate bounds by key classes | Touches apply/sameRows/validateSaved/removeRow/setRowQuantity + app handlers — done in T40 with keyed compat |
| D2 | Three vocabulary surfaces (input aliases, output speech map, ASR prompt) drift independently — root cause family of findings 80/167/172 | 80, 167, 168, 172 | Catalog-driven derivation where possible (runtime Hindi forms ✓, spokenCatalogWords ✓); pin tests per surface | ASR prompt deliberately catalog-free (T37 decision stands) |
| D3 | Pending-state machine grew organically (5 kinds, queue, foreign capture) with per-kind quirks (170/173/174/175) | 159, 170–175 | Incremental hardening per finding; no rewrite (risk) | Rewrite priced as High risk tonight; defer |
| D4 | Order model is purchase-only (see order-anatomy doc) | 155, I1–I5 | Phased: T40 returns → T41 compound units → T42 scheme annotation → T43 khata design | Each phase independently reviewable; khata needs privacy design |

## E. Research & exploration

| ID | Question | Why it matters | Method | Completion |
| --- | --- | --- | --- | --- |
| E1 (=T22) | Human exact-field counts per engine arm | OD-G slots; T9/T10 thresholds | Frozen protocol pack (ready) | ≥3 speakers/arm runs logged |
| E2 (=T23) | Shop vocabulary, return policies, scheme handling, case/box speech | Catalog data (T11), return policy reality (T40 policy fields), 125 grammar forms | 6-shop observation (checklist ready) | Vocabulary + policy record |
| E3 | IndicConformer RNNT/originals vs CTC conversion delta | Pool completeness for OD-G | HF access + rerun on same clips | Score row with provenance |
| E4 | Sarvam/Gemini/Deepgram arms | Cloud slot evidence | Keys + consented runs | Benchmark rows |
| E5 | Browser recogniser real accuracy | Fallback slot truth | Device runs (finding 17 class) | Tier-4 counts |

## F. Unfinished / superseded

| ID | Work | Disposition |
| --- | --- | --- |
| F1 | Finding 166 option (a) brand stripping | **Superseded** by owner correction: recorded brand lines (seeded); generic strip remains only for unseeded combos. Preserve: brand-alone/unknown-brand honest rejects |
| F2 | Demo-script stale sentences (namak teach, boundaries) | Fixed same-day, dated notes kept |
| F3 | `scores.json` pre-grammar expectations (08–10 safe-reject) | Superseded by reclassification; pool1/pool2 backups preserved |
| F4 | Parallel session's finding-184/189 app code | Integrated (id fix + tabindex); keep their tests as pins |

## G. Documentation gaps

| ID | Gap | Action |
| --- | --- | --- |
| G1 | Register §2 State lag (129/135/155/157/167/168 cells vs chronicles) | Hygiene pass: update cells to chronicle-verified states (separate small batch; do not rewrite history, append corrections) |
| G2 | IDs 171/190 unlocated in parse | Locate rows or record absence at next hygiene pass |
| G3 | Order anatomy now documented (this pass) | T23 checklist should add returns-policy capture rows (next pack revision) |

## H. Testing / validation gaps

| ID | Missing verification | Risk |
| --- | --- | --- |
| H1 | Real-speaker ASR (all arms) | Engine promotion on synthetic only |
| H2 | Phone/LAN device run (TLS profile) | Item 9 shipped code-verified, device-unverified |
| H3 | Returns grammar (new this pass) | Covered by T40 fixtures; human phrasing unprobed until T23 |
| H4 | Case/box speech forms | T41 unprobed until T23 |
| H5 | One transient full-suite failure observed once (speech-text, parallel load) — green isolated + reruns | Possible load flake; watch |

## I. Skills / capabilities

Used: reviewer subagent rounds 13–19 (independent verification each
batch), CDP browser harness, Docker container receipts, benchmark
runners. Gaps: none missing for current scope; T22/T23 need human
facilitation capability (owner-side), not agent tooling.

## J. Owner decisions

| ID | Decision | Options | Recommendation | Blocked |
| --- | --- | --- | --- | --- |
| J1 | Freeze/commit (T3) | Authorize / hold | Authorize when ready — judges see stale public build until then | Public visibility of all today's work |
| J2 | Phase A returns build now vs after T23 | Build now (trade taxonomy is strong) / wait for shop policy evidence | **Build now** (this pass): grammar/model from trade taxonomy; per-supplier policy fields stay optional data, T23 validates wording/policy, not existence | T40 |
| J3 | OD-G engine slots | Decide after T22 / decide on synthetic now | After T22 (promotion rule stands) | T9/T10/T12 |
| J4 | Khata/credit scope (T43) | Design-only now / defer | Defer build; design after T23 (privacy-sensitive) | T43 build |

## K. Reconciled totals (with lag caveat)

Register IDs present in tables: 184 distinct (≤198 claimed; gaps G2).
Chronicle-verified closed (incl. §26a hygiene + today's batches):
≈120–125. Genuinely open: CX arc subset (170, 173–175, 177, 179,
181–183, 185–188, 192–198 ≈ 20), gated pre-169 set (11, 26, 60,
115, 117, 131-half, 155, 156-half ≈ 8), seeds/deferred (G5/P5/D3
class). All open items carry dispositions in §A/B/C above — none
silent. Exact single-number totals are **not** claimed until the G1
hygiene pass lands; ranges here are the honest state.

## Task inventory (new IDs continuing T40+)

| Task | Findings | Outcome | Priority | Depends on | Acceptance |
| --- | --- | --- | --- | --- | --- |
| T40 Phase A returns | I1,I4,I6,D1,N5 | Buy/Sell/Return draft kinds; return lines {reason,batch?,expiry?}; keyed row identity; readback/recovery/UI | P0 (this batch) | — | Fixtures per reason + validateSaved round-trip + purchase/return coexistence; suite green |
| T41 Case/box units | I2 | Compound-unit quantities (box/case → pcs) per SKU data | P1 | T40 | Speech forms probe + fixtures |
| T42 Scheme annotation | I3 | Free-qty line annotation (Actual vs Billed) | P2 | T40 | Fixtures; copy text shows free qty |
| T43 Khata ledger design | I5 | Design doc: append-only ledger, limits, privacy | P2 | T23 evidence | Design reviewed; no build yet |
| T44 CX batch (170,173,175,177,179,181–183,185–188,192–198) | A-table | UX/copy/focus fixes in small reviewed batches | P1–P3 per item | — (174/178/180/191/172/176 closed this pass; 189 closed) | Per-item fixtures |
| T45 Register hygiene (G1/G2) | N1,N3 | §2 State cells reconciled to chronicles; 171/190 located or recorded absent | P1 | — | Parser recount matches chronicle derivations |
| T22/T23 runs (existing) | E1,E2 | Human counts + shop vocabulary/policies | P0 after hackathon | Owner scheduling | Protocol completion criteria |
| T3 freeze (existing) | 11,60,131 | Commit/push/fresh build/PDF/video | P0 on authorization | Owner word | Receipts per T3 criteria |

## Execution batches

- **Batch 1 (this pass):** T40 returns + CX fixes 174/178/180 +
  this inventory. Entry: owner directive. Exit: suite green,
  round-20 review.
- **Batch 2:** T44 remainder smalls (170/173/175/177/179…) —
  independent, any time.
- **Batch 3:** T41 → T42 (sequential on T40 row model).
- **Batch 4:** T22/T23 field runs (people) → OD-G decision (J3),
  T11 vocab growth, T39 inbox induction, T43 design input.
- **Batch 5:** T3 freeze on authorization (independent of all).

Critical path: T3 (authorization) ∥ Batch 4 (people) — longest lead
is people; everything else is agent-executable now.
