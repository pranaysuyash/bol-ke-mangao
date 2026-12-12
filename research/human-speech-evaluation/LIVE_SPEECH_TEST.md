# Live Hindi/Hinglish speech test

Prepared 30 November 2026. Status: ready to run; no new speech was captured in preparing this sheet. This is an initial diagnostic, not a representative accuracy study.

## Setup

- Use a separate local test origin with fictional details; preserve any existing drafts. Check the app's displayed provider before recording.
- Agree with each speaker whether audio is sent to a provider, whether it will be retained, and any call or spending limit. The app does not normally save recordings. Retaining audio requires the speaker's consent and an agreed location and retention period.
- Record: date, speaker ID (no real name), browser/OS, device/microphone, quiet or noisy setting, app version or source hash, provider/model and prompt, and whether the speaker agreed to any recording retention.
- A moving input meter indicates signal, not proof that the intended words were captured. OpenAI transcripts can be applied to the draft immediately; watch the draft after every turn. Local, recovered, and time-limited transcripts require review.

## Eight-turn walkthrough

Use customer mode and a fresh fictional draft. The speaker may phrase each task naturally; record the actual words and intent. Stop and record any wrong mutation. An operator should not silently repair it.

| Turn | Speaker's task | Expected result |
| --- | --- | --- |
| 1 | Give a fictional customer name, e.g. “customer ka naam Anita”. | Name matches what was spoken. |
| 2 | Give a fictional note, e.g. “note kal subah lena hai”. | Note preserves all spoken details. |
| 3 | Add four 100 g chai packets and two 500 g chai packets. | Two chai lines, quantities 4 and 2. |
| 4 | Say “chai teen kar do” without identifying the pack. | Ask which pack; neither line changes. |
| 5 | Specify the 100 g pack. | Only the 100 g line changes to 3. |
| 6 | Add two 1 kg chini packets. | One chini 1 kg line, quantity 2. |
| 7 | Request an unsupported item, such as salt. | Explain or decline; no unintended line or change. |
| 8 | Review, then say “draft save karo”; reload after preserving the test result. | Saved customer draft contains exactly chai 100 g × 3, chai 500 g × 2, chini 1 kg × 2, the spoken name and note; no additional lines. |

If playback blocks saving, use the app's explicit on-screen review action and record it. Record a failure, timeout, denial or retry even if a later attempt works. Repeat selected matched tasks in a described noisy setting and with other consenting speakers; do not report a population accuracy rate from a small convenience sample.

## Attempt record

Copy this row for each turn and retry. Reference means the words and intent confirmed by the speaker; do not infer intent from the recognition result.

| Speaker / turn / attempt | Condition | Actual spoken words and intended fields | Visible transcript | Provider / fallback | Draft before → after | Clarification or error | Corrected? | Result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | | | | | |

Label the input as **live speaker**, **physical speaker-to-microphone replay**, **injected recording**, or **direct file/provider call**. Never count the latter three as live speech. Record a missing transcript or provider as unknown, not as a success. If audio is not retained, the written record cannot independently establish what entered the microphone.

**Fallback-counter read-point (finding 162, added 12 December 2026):** before *any* page reload in a session (including the turn-8 reload), read `window.__bolKeMangaoVoiceFallbacks()` in the console and record the snapshot here. The counter is in-memory by privacy design — a reload destroys it, and finding 74 must never be sized on false zeros from a forgotten reload. Counts are reasons only (`unmapped` / `speak-failed`); no reply text is recorded.

## Score

- **Item and pack:** count exact canonical product/pack matches, and separately list missing, wrong and extra lines. Treat 1 kg as 1000 g only when unambiguous.
- **Quantity:** for each correctly matched item and pack, compare the exact integer; list wrong or missing quantities and extra lines.
- **Name:** retain the raw result; report exact match and a separate match after pre-agreed case, whitespace and transliteration normalization. Different names are errors.
- **Note:** report exact normalized text and a separate human judgment that all intended details, including negation, time and date, are preserved; list missing or invented details.
- **Clarification:** pass only if an ambiguous turn asks the needed question without changing the draft beforehand.
- **End-to-end:** pass only if saved and reloaded fields all match intent with no extra lines. Report first attempts separately from corrected results.

For each field report correct / applicable reference fields, plus wrong, missing and extra. An unrequested field is not in the reference denominator, but an invented field remains an error. A single unintended mutation is recorded even if later corrected. Do not interpret a fluent transcript or HTTP success as an accurate order.

## Evidence boundary

Existing prerecorded samples and model comparisons are in `results.json`, `openai-model-comparison.json`, and `prompt-comparison.json`; their limitations are indexed in `../EXPLORATION_MAP.md`. After an authorized run, record observations in the existing audit and exploration map, without overwriting earlier evidence. Paid calls, publication, submission, and sharing source code require their applicable authorization.
