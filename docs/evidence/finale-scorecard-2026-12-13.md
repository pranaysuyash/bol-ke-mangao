# Finale evidence scorecard — 13 December 2026

One-page judge-facing summary. Every claim states its evidence tier
(Tier 1 static, Tier 2 test, Tier 3 integration, Tier 4 browser/device,
Tier 5 production-like). External scoring estimates are labelled as such;
nothing here claims real-shopkeeper or production proof.

| Capability | Evidence | Tier | Honest gap |
| --- | --- | --- | --- |
| Hindi/Hinglish order parsing, pack + quantity association | Engine tests; probed example sentences 12 Dec | 2 | 3 SKUs; multi-product and negation/relative corrections safely reject (backlog 125) |
| Ambiguity: asks pack, changes nothing | Tests + browser pairs | 2/4 | Natural pack wording unmeasured with humans |
| Atomic draft changes, review-before-save, readback | Tests (S2/S3 held) | 2 | Misheard-but-valid quantities remain possible; review is the control |
| Save/reload on device, separate restock + customer drafts | Browser passes, delete/undo fixture run | 4 | One device/origin only; no sync by design |
| Customer delete + 10 s undo; delete-all two-step | Headless run 11 Dec | 4 | Buttons scripted, not person-typed |
| Stop-the-reply (44) | Browser hierarchy + real-WAV run 11 Dec | 4 | Absent from public HEAD `bac3a4a` until freeze (T3) |
| Local Shruti ASR (ARM64) + budgeted OpenAI fallback (empty-only) | Docker integration, ledger tests | 3 | Human accuracy on current Shruti unmeasured (T4) |
| Browser recognition fallback → transcript review only | Stubbed-browser run | 4 | Vendor path/privacy and real accuracy unverified |
| Local Hindi TTS + browser fallback, named in status line | Real-stack playback 10 Dec | 3/4 | No matched listening panel yet (T6); 74 fallback counted since 12 Dec |
| Security headers, CSP, loopback bind, rate cap | Tests + live stack | 2/3 | Local demo only; not hosted (T15/T16) |
| Hand-off: copy draft text, download/import saved drafts | Unit/static tests; controls rendered 390 px 12 Dec | 2/4 | Click paths not yet driven in browser; app never sends (by design) |
| Two-tab badge truth (97 Option A) | Pure decision unit-tested; guard prevents loss | 2 | Two-tab runtime rerun still owed before 97 closes |
| Market: 7.92 cr ASUSE establishments (deck slide 6) | PIB-sourced figure | — | All-sector count, not kiranas; bottom-up sizing is a labelled hypothesis (121) |
| Competition | Bizom×SquadStack (25 Nov 2026) and Paisa AI verified by web search 12 Dec | — | Positioning hypothesis only; no hands-on competitor test (122) |

External estimate, for orientation only: ChatGPT Grand Finale review scored
the **public** `bac3a4a` build at Round 1 67/100, Round 2 65/100 (its own
rubric decomposition, no runtime test). The local tree additionally
contains findings 44, 95–119, but until the freeze commit (backlog T3) a
judge opening the public repo sees `bac3a4a`, not this tree.

Version pin: local tree uncommitted on `bac3a4a` + dirty changes;
`npm test` 219 pass / 0 fail (12 Dec 2026, after independent review rounds; re-pin again at the freeze revision per finding 138); pitch PPTX nine slides, PDF
still the 30 Nov eight-slide file (finding 60); demo video not recorded.

Currency note (12 Dec 2026, Council 4 / backlog finding 138): 167 was a
mid-day count of a tree that moved through the day (167 → 168 → 178 with
the hands-free voice batches, §13–§14) and ended at **178 pass / 0 fail**
(Lead run at documentation time; Python 3 pass). Treat the pinned number
as the 167-batch snapshot only; re-pin one count against the frozen
revision at T3 before any judge reads this card.

Correction (12 December 2026, evening — backlog §26.6): row 1's
"negation/relative corrections safely reject" wording is superseded
for anchored forms — negation with a matching current quantity,
relative add on a single-line draft, and draft-local voice remove now
apply (each anchored, honest-reject otherwise). Suite at that point:
301 pass / 0 fail. Re-pin again at the freeze revision per finding 138.
