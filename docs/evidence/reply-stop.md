# Stop control for a spoken reply — 11 December 2026

Finding 44 asked for a way out of a long reply. A reply held the whole screen
for `max(12 s, 220 ms × characters)` with no control.

## What changed

- One `Stop the reply` button sits under the reply text. It shows only while a
  reply plays, so it cannot be mistaken for a draft action.
- A stop ends the audio (or the browser voice) and finishes the turn as **not
  played**. The readback stays open, the review control appears and Save is
  reachable. The status line says `Reply stopped. Review the draft on screen and
  confirm below before saving.`
- The 12 s watchdog stays as a backstop for a voice service that never answers.

## Page run

- Working tree, `http://127.0.0.1:3111/`, 390 × 844 CSS px, DPR 2, headless
  Chrome.
- Saved customer order: Anita, `chai 100 g × 4`.
- `/api/speak` was stubbed to never answer, so the reply stayed in playback.
- Command typed into the Transcript field: `chai 100 gram 6 packet`, sent with
  **Use transcript**. No microphone.

| Point | Badge | Status | Stop control | Review control | Save | Stored |
| --- | --- | --- | --- | --- | --- | --- |
| Before the change | `SAVED ON DEVICE` | `Ready when you are` | hidden | hidden | enabled | `4` |
| While playing | `NOT SAVED` | `Playing reply…` | shown | hidden | disabled | `4` |
| After Stop | `NOT SAVED` | `Reply stopped. Review the draft on screen and confirm below before saving.` | hidden | shown | enabled | `4` |
| After review | `NOT SAVED` | `Draft reviewed. You can save it on this device.` | hidden | hidden | enabled | `4` |
| After Save | `SAVED ON DEVICE` | playback of the save reply | shown | hidden | disabled | `6` |

The screen came back at once on Stop. The change was not lost, and it was not
saved without the review.

## Images

- `reply-stop-playing-mobile.png` — the stop control under the reply, Save
  disabled.
- `reply-stop-stopped-mobile.png` — the stopped line, stop control gone, review
  control shown.

## Limits

- The voice service was stubbed. No real WAV played and the browser voice was
  not used in this run.
- Buttons were activated by script, not by a mouse or a keyboard. No screen
  reader, no focus-order check.
- One browser, one viewport. The 12 s watchdog was not waited on.
