# Stop control against real audio — 11 December 2026

The earlier stop check used a voice service that never answered. This note
records the same control with a real WAV and with the browser-voice fallback.

## Setup

- App: `http://127.0.0.1:3111/`, `ASR_URL=http://127.0.0.1:3113`.
- Speech stub on 3113: `GET /status` → `{"provider":"local"}`; `POST /speak` →
  a real 3.48 s WAV, 22 050 Hz mono, made by macOS `say` and served
  `Content-Type: audio/wav`. The app server proxied it on `/api/speak` and ran
  its own RIFF check.
- Browser: headless Chrome, 390 × 844 CSS px, DPR 2, started with
  `--autoplay-policy=no-user-gesture-required`.
- `Audio` was wrapped in the page so the created element could be read; the
  page code itself was not changed.
- A saved customer order (Anita, `chai 100 g × 4`). The change was typed:
  `chai 100 gram 6 packet`, sent with **Use transcript**.

## Real WAV through `/api/speak`

| Point | Audio element | Status | Stop | Review | Save |
| --- | --- | --- | --- | --- | --- |
| Playing | `paused false`, `0.00 s / 3.48 s` | `Playing reply…` | shown | hidden | disabled |
| 0.9 s later | `paused false`, `0.76 s / 3.48 s` | `Playing reply…` | shown | hidden | disabled |
| Stop pressed | `paused true`, `0.76 s / 3.48 s`, `ended false` | `Reply stopped. Review the draft on screen and confirm below before saving.` | hidden | shown | enabled |
| 1.5 s later | `paused true`, `0.76 s / 3.48 s` | same | hidden | shown | enabled |

The audio advanced while it played, stopped at 0.76 s, and did not move again.
The turn resolved as not played: the review control appeared and Save was
open again.

## Browser-voice fallback

`/api/speak` returned 500, so the page used `speechSynthesis`. Headless Chrome
has no installed voices, so the speech API was replaced in the page with a
recorder: `speak()` records the text and never ends; `cancel()` counts calls.
The app's calls were observed, not a real operating-system voice.

| Point | Speech calls | Status | Stop | Review |
| --- | --- | --- | --- | --- |
| Playing | `speak` once with `कस्टमर ड्राफ्ट में 100 ग्राम चाय के 7 पैकेट.`, `cancel` 1 (the reply start) | `Playing reply…` | shown | hidden |
| Stop pressed | `cancel` 2, no second `speak` | `Reply stopped. Review the draft on screen and confirm below before saving.` | hidden | shown |
| 1.2 s later | `cancel` 2 | same | hidden | shown |

## Image

`reply-stop-real-audio-mobile.png` — the stopped state after the real WAV.

## Limits

- No sound was heard: this machine's headless browser has no speakers in the
  test. Playback was measured from the audio element's clock, not by ear.
- The speech stub is not the Python service. It returned a real WAV file and the
  app's proxy and player handled it.
- The browser-voice phase used a recorder in place of the speech engine.
- Scripted clicks and input. One tab, one viewport. No screen reader. The 12 s
  watchdog was not reached.
