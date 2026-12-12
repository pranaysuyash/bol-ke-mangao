# T22 summary + OD-G decision worksheet (fill after the run)

Counts per arm × condition over applicable denominators (UTTERANCES
classes: exact denominators U01–U04, U08–U16, U19, U22–U24; clarify U05, U07;
save U06; safe-reject U20, U21; name-exact U17 (exact +
normalized columns separate); note-preserved U18. Answer-card
turns (A1–A3) are recorded as attempt 2 of their parent utterance
(U05/U07/U11/U12) and count inside the parent's denominator.
Report first attempts. Wrong mutations are listed by utterance,
never averaged away.

## Counts

| Arm | Condition | Exact /n | Clarify pass /n | Save /n | Safe-reject pass /n | Miss | **Wrong mutations** |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A Shruti | quiet | | | | | | |
| A Shruti | noise | | | | | | |
| B Maya | quiet | | | | | | |
| B Maya | noise | | | | | | |
| C Browser | quiet | | | | | | |
| C Browser | noise | | | | | | |
| D OpenAI (consented) | quiet | | | | | | |
| D OpenAI (consented) | noise | | | | | | |
| E Typing | quiet | | | | | | |

## Promotion gates (challenger vs arm A, same utterances)

Applied per slot from the §15 rule — a challenger fills a slot only if
**all** applicable gates pass on human counts. Evaluate per condition
(quiet and noise separately) and pooled; pooled is reference only and
must not mask a per-condition regression. With ≥3 speakers/arm these
counts are **exploratory**: the gate reads the paired swap subset
(PROTOCOL §3) alongside pooled counts and says so in the decision
record — small-n counts alone do not promote an engine.

| Gate | B Maya | C Browser | D OpenAI | IndicConformer route* |
| --- | --- | --- | --- | --- |
| Exact gain ≥15 percentage points vs A | ☐ | ☐ | ☐ | ☐ |
| Wrong mutations = 0 (all conditions) | ☐ | ☐ | ☐ | ☐ |
| Fallback-trigger rate ≤40% of turns | ☐ | ☐ | ☐ | ☐ |
| Cost ≤10% of ARPU per successful order at projected volume | ☐ | ☐ | ☐ | ☐ |
| Latency acceptable on test device (record s/turn) | ☐ | ☐ | ☐ | ☐ |
| Privacy/consent fits slot (local-only slot = no egress) | ☐ | ☐ | ☐ | ☐ |

\* IndicConformer enters only if an RNNT/originals route is wired
before the run; otherwise its synthetic result (§26.3) stands untested
on humans — record that explicitly, do not borrow CTC numbers as RNNT.

## Slot decision record (OD-G)

| Slot | Chosen engine | Evidence (counts above) | Conditions (when it fires) | Disclosure line shown |
| --- | --- | --- | --- | --- |
| Primary | | | | |
| Secondary | | | | |
| Fallback (empty/fail) | | | | |
| Out of chain (eliminated) | | | | |

Decided by: ____________  Date: ____________  Owner sign-off: ____________
Limitations carried forward (speaker↔arm confound, sample size,
retention tier reached): ________________________________________
