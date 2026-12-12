# T22 protocol — human benchmark feeding OD-G (frozen-ready, 12 Dec 2026)

Purpose: replace synthetic ordering with **counts from real speakers**
on the same utterance set, per condition, per engine arm. Headline
reporting is counts, not rates (backlog T4). This protocol freezes the
arms, conditions, and scoring *before* the first speaker so results
cannot be tuned after the fact. Amendments require a dated note here.

## 1. Participants

- 10–12 Hindi/Hinglish speakers. Mix preferred: shopkeepers/counter
  staff if recruitable, otherwise general speakers; record speaker
  type (`shopkeeper` / `general`), age band, and languages used daily.
- At least 3 speakers are **uncoached** (finding 120): they get only
  the task cards, no demonstration, no correction during their block.
- Speaker IDs are codes (`S01`…), never names, in every record.
- Consent (CONSENT.md) signed before any audio. The cloud arm needs
  its separate opt-in tier; declining it excludes that arm only.

## 2. Arms (engines under test)

| Arm | Route | Notes |
| --- | --- | --- |
| A — Shruti local | current app primary (Docker ASR) | the profile being challenged |
| B — Maya local | research candidate (bench venv route) | wired as an alternate test profile for the day; same app/parser |
| C — Browser Web Speech | browser recogniser → transcript review | vendor path; record browser + device |
| D — OpenAI cloud | consented only (tier B) | budgeted call cap agreed with speaker first |
| E — Typing control | facilitator types the *recorded actual spoken words* into the transcript box after the session | parser-only baseline; isolates ASR from parser loss. **Facilitator-run, no speaker time** — this is what makes the arithmetic work: voice arms A–D need ≥3 speakers each = 12 speakers, inside the 10–12 recruitment (target exactly 12). |

Pool context (backlog §26.2): Whisper-base and faster-whisper-base are
eliminated by prior evidence and do not re-enter without new contrary
data; IndicConformer (gated originals; sherpa CTC conversion ran in
step 2) joins arm B's bench only if an RNNT/original route is wired
before the day — otherwise its synthetic result stands as recorded.

## 3. Design per speaker (~35–45 min)

- **Quiet block:** all 24 utterance cards (§UTTERANCES) in the
  speaker's assigned voice arm A–D (rotate arms across speakers,
  ≥3/arm; arm E is facilitator-run from the session record).
- **Noise block:** 12 core cards (U01–U06, U11, U12, U13, U15, U17,
  U19) re-spoken in the same arm under staged shop noise.
- Half the speakers (alternating) swap to the *next* arm for the noise
  block on core cards U01–U06, giving same-speaker cross-arm pairs.
  Record which pattern each speaker ran; the speaker↔arm confound in
  the main design is a stated limitation, mitigated by these pairs
  and by pooling ≥3 speakers per arm.
- First attempt always counts. Retries/corrections are recorded as
  separate attempts, never overwritten (LIVE_SPEECH_TEST rules).

## 4. Conditions and capture

- Quiet: closed room, mic 30–50 cm, no playback.
- Staged noise: one fixed noise track (record its file/name here
  before day one: __________) played from a loudspeaker at mic
  distance, target ≈65 dBA measured at the mic (phone dBA apps are
  uncalibrated — record app, device, measured value, and distance).
  Claim is **same nominal level and same track**, not identical
  acoustic conditions across rooms.
- Session header (once per day): date, room, mic/device, noise
  track file, measured dBA + app/device, app source hash.
- Before any recording: photo/read of the on-screen provider line;
  check it matches the intended arm. Mismatched provider = aborted
  turn, recorded as such.
- Per turn: draft state before → after (facilitator log or two
  screenshots), visible transcript, outcome class. Read
  `window.__bolKeMangaoVoiceFallbacks()` **after every turn** and
  record the cumulative snapshot in the sheet (finding 162; counter
  is in-memory by design — a reload destroys it). Per-turn attribution
  is the delta between consecutive snapshots; the summary's
  fallback-trigger rate denominates by turns with delta > 0 / total
  turns (the counter itself increments per reply).
- Audio retention only under consent tier C. Without retention, the
  record is transcript + draft states (evidence label: Tier 4 live
  run, facilitator-recorded). Never label replayed/injected audio as
  live speech (LIVE_SPEECH_TEST evidence boundary).

## 5. Scoring (verbatim from LIVE_SPEECH_TEST §Score)

Exact-field counts per field (item/pack canonical match, quantity
integer, name exact + normalized separately, note details preserved);
clarification passes only if it asks without changing the draft;
end-to-end pass only if saved+reloaded fields all match with no extra
lines. **Wrong mutation** = any unintended draft change on a turn —
stop, record, never silently repair; one wrong mutation is reported
as its own line, never averaged away. Report per arm × condition:
exact / clarification / save-ok / safe-reject-pass / miss /
wrong-mutation counts over the applicable denominators
(SUMMARY-WORKSHEET.md).

## 6. Decision feed (OD-G)

Counts go into SUMMARY-WORKSHEET.md gates per challenger vs arm A:
≥15-point exact gain on the same utterances, 0 wrong mutations,
fallback-trigger rate ≤40%, cost ≤10% of ARPU, latency acceptable on
the test device. Slots (primary/secondary/fallback) are then filled
from the full §26.2 pool — decided then, not presumed now; provider
line must disclose whatever profile results. Owner signs the slot
record; dissent/limitations stay attached to the counts.
