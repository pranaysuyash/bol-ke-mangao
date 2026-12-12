# Speech cap decision — 11 December 2026

## Default changed from 20 to 40

The per-route rolling window default for `SPEECH_REQUESTS_PER_MINUTE` was changed
from 20 to 40, as measured on 11 December 2026.

### Measurement

- One turn makes one `POST /api/transcribe` and one `POST /api/speak` request.
- At 390 px, 3.48 s replies held the page to 17 turns/min (3.59 s per turn).
  Near-instant replies reached 102 turns/min, but only because a script answers
  with no human pause.
- A fast person answering a short question is about 20 turns/min.
- The default is 40: two times the measured burst for the slow page (17 × 2 ≈ 34),
  about twice a fast person's rate (20 × 2 = 40), leaves room for retries and a
  second open tab, and still stops a tight loop (41st request gets `429` with
  `Retry-After: 60`).

### Test confirmation on 11 December 2026

- 40 `POST /api/transcribe` calls were allowed; the 41st returned `429` with
  `Retry-After: 60`, and `GET /` returned 200.
- With `SPEECH_REQUESTS_PER_MINUTE=1`: the first call was 503 (no service), the
  second 429, and each route kept its own allowance.

### Files changed

- `server.js` line 102: `export const DEFAULT_SPEECH_LIMIT = 40;`
- `server.js` line 103–105: `resolveSpeechLimit()` reads env, defaults to 40
- `.env.example`: `SPEECH_REQUESTS_PER_MINUTE=40` (was 20)
- `tests/speech-rate-limit.test.js`: assertions added — `DEFAULT_SPEECH_LIMIT === 40`,
  env parsing returns 40 for blank, bad, zero values, and 12/9999 are bounded to 600
- `docs/PRIVACY_AND_COST_POLICY.md`: updated the default explanation with the
  measured ceiling (40)
- `docs/AUDIT_BACKLOG.md`: rows 103 and 6 updated to default 40

### Option, not guess

The value is a measured ceiling, not a guess. Change `SPEECH_REQUESTS_PER_MINUTE`
in the environment to adjust the cap.
