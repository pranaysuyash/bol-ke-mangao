# Speech data and cost policy

Date: 9 December 2026. Status: records current behavior and vendor terms.
Owner of the product rule: the project operator. Finding: 17 in
`AUDIT_BACKLOG.md`.

This file answers two questions. What personal data leaves this device? What can
one recording cost? It describes the code in this checkout and the vendor terms
read on 9 December 2026. It is not a legal opinion.

## 1. What stays on the device

- Drafts are stored in browser `localStorage` under one origin: restock items,
  customer item rows, customer names and customer notes.
- The app has no account, no server-side database and no telemetry.
- Audio is never stored on disk. The browser holds it in memory for the
  request; after a microphone attempt the app could not understand, the
  recording is kept in memory only until you tap the cloud-retry button,
  start a new recording, switch or load a draft, delete saved data, or
  reload the page — then it is released.
  The local recogniser writes a temporary WAV inside a temporary directory and
  deletes it when the call returns.
- The migrated legacy customer key is removed after a successful copy (finding
  42). There is no second copy on the device.
- A saved customer order can be deleted by name. Deletion removes it from the
  storage key at once, and a 10-second in-memory undo is offered. The undo copy
  is never written to storage and disappears on reload or when the window
  closes. "Delete all saved data" removes the customer key, the legacy key and
  the restock key, after a two-step confirm.
- Deletion of one order does not clear the browser's own history, cache or
  downloads. It is a storage-key operation, not a browser-wide erase.
- An unsaved draft lives in memory only, one per tab. A reload, a closed tab or
  a crash loses it, and the page says so. Two tabs do not merge drafts: the
  second save is refused with a message and keeps the unsaved work on screen,
  and the recovery text lets a person copy that work before reloading. This is
  the recorded product rule (finding 3, decided 10 December 2026). A stored
  draft-recovery feature was rejected because it would add a private-data
  surface and a second write path for no order that the prototype must keep.
- Hand-off is user-initiated only (added 12 December 2026, finding 114):
  "Copy draft text" puts the current draft's text on the clipboard for the
  owner to paste anywhere; "Download saved drafts" writes one JSON file
  holding the saved records (names and notes included) to wherever the
  browser downloads go; "Import saved drafts" replaces saved records from
  such a file only after validation and an explicit confirm. The app itself
  transmits none of this anywhere. A downloaded file is plaintext personal
  data — the page says to keep it private, and deletion inside the app does
  not erase an exported file.
- Voice-fallback counting is reason-only and in-memory (added 12 December
  2026, finding 119): how many replies fell back because a word was unmapped
  or speech failed. No reply text is counted, stored, or sent; the counts
  die with the page.
- Catalog additions and the observations inbox (added 12 December 2026,
  findings 156/OD-K, tasks T30/T31): when a spoken item is not in the
  catalog, the app asks whether to add it; saying yes and giving a pack
  size adds that shop-item word to this device's catalog (stored under one
  key, item names only). Saying no keeps the word in a bounded in-app
  "noted items" list (maximum 20 shop-item words, no customer names or
  notes, no audio) so the shopkeeper can see what was heard but not added.
  Delete-all clears the observations list with the drafts; catalog
  additions stay until the browser data is cleared. Nothing here is sent
  anywhere.

## 2. What can leave the device

Audio leaves the device only when **all** of these are true:

1. `OPENAI_API_KEY` is set.
2. `OPENAI_FALLBACK_ENABLED=1`.
3. `OPENAI_FALLBACK_MAX_CALLS` and `OPENAI_FALLBACK_BUDGET_MICROUSD` are
   positive, and `OPENAI_FALLBACK_RESERVE_MICROUSD` is positive and not larger
   than the budget.
4. The local recogniser returns an empty transcript for that recording.

The request goes to `https://api.openai.com/v1/audio/transcriptions` with
`model=gpt-transcribe`, a fixed English prompt, and a mono 16 kHz WAV of at most
30 seconds. The recorded speech can contain a customer name or note. No draft
rows, customer records or storage contents are sent. The reply is a transcript.

Two further paths move words off this device, disclosed here for completeness
(finding 160). When the local speech service is down and the browser offers its
own recogniser, the page uses that engine automatically: the browser vendor
receives the audio under its own terms, with no budget gate. Separately, the
on-screen help suggests Wispr Flow — a third-party cloud dictation tool — as
a way to fill the typed transcript field when recognition is unavailable;
using it sends the dictated words to Wispr’s service under Wispr’s own terms.
The app never invokes Wispr Flow itself, and neither path ever receives draft
rows, customer records or storage contents.

With the defaults in `.env.example` (all limits `0`), step 3 is false and no
audio leaves the device. Existing deployments may have changed these values;
check the running environment, not the template.

### The browser recogniser path (added 11 December 2026)

When `/api/speech-config` does not answer, the page uses the browser's own
recogniser instead of disabling the record button. That engine is outside this
project: Chrome sends the microphone audio to its own speech service under the
browser vendor's terms, and this server never sees it. The page states this in
the provider line, and the app cannot meter or stop that path except by typing
in the transcript field or using a browser without the API. The recognition
result is only placed in the transcript field for review; it never changes the
draft by itself.

Truth status: **observed in the page code and in a browser run with a stubbed
recogniser.** The vendor path itself was not measured: no real-speaker run, no
cost check and no retention check on that path.

## 3. What OpenAI documents

Read from the vendor pages on 9 December 2026:

- API data is not used to train or improve models unless the customer opts in,
  since 1 March 2023.
  Source: https://developers.openai.com/api/docs/guides/your-data
- The endpoint table lists `/v1/audio/transcriptions` as: not used for training,
  **no abuse-monitoring retention**, no application-state retention, and
  eligible for Zero Data Retention.
  Source: same page, "Storage requirements and retention controls per endpoint".
- Outside that table, OpenAI says it may retain API inputs and outputs for up to
  30 days for abuse monitoring, or longer when legally required or needed to
  prevent harm. Zero Data Retention needs prior approval.
  Source: https://openai.com/api-data-privacy

Truth status: **documented by the vendor, not independently verified.** These
terms can change without notice. Re-read the pages before repeating them in a
deck, demo or submission form.

## 4. Cost model

- List price for `gpt-transcribe`: USD 0.0045 per minute of audio.
  Sources: https://developers.openai.com/api/docs/models/gpt-transcribe and
  https://developers.openai.com/api/docs/pricing
- The app caps one recording at 30 seconds, so the worst case for one fallback
  call is 0.5 minute × 0.0045 = **USD 0.00225**, that is 2,250 microdollars.
  (Corrected 12 December 2026: earlier revisions of this file said 225 — a
  10× understatement. Defaults ship disabled at 0, so no configured
  deployment relied on the wrong example; fix any local copy that used it.)
- A call is reserved before the audio is sent. The reservation is stored in
  `/var/lib/bol-ke-mangao/budget.sqlite3` inside the Compose volume
  `speech-budget`. `max_calls` and `budget` are **lifetime limits** for that
  volume.
- A reservation is not refunded when the cloud call fails or returns an empty
  transcript. A failed attempt still uses one call and its reserve amount. This
  is deliberate: the app cannot know whether the provider billed the request.
- The mounted ledger is the single source of truth for spend. Deleting the
  volume resets both counters.

Example values for a bounded demo, not current defaults:

```sh
OPENAI_FALLBACK_ENABLED=1
OPENAI_FALLBACK_MAX_CALLS=20
OPENAI_FALLBACK_BUDGET_MICROUSD=45000   # USD 0.045 = 20 × 2250
OPENAI_FALLBACK_RESERVE_MICROUSD=2250
```

With these values, the ledger stops the fallback after 20 reserved calls or
USD 0.045, whichever comes first. Actual billing is determined by OpenAI, and
the list price can change. Set the reserve from the longest recording you
allow: seconds × 0.0045/60 USD, rounded up to whole microdollars — for the
30-second cap that is 2,250, never 225.

### The local request cap (added 11 December 2026)

Each local speech route (`POST /api/transcribe`, `POST /api/speak`) has its own
rolling window of `SPEECH_REQUESTS_PER_MINUTE` requests over 60 seconds, default
40. A request over the cap gets `429` with a `Retry-After` header, and the page
shows the wait. The routes count separately, so a burst of speech does not close
the transcribe route. This is a count limit, not a spend limit; the ledger above
is the spend limit. It stops a local process, a stuck page or a test loop from
spending the provider budget and from pinning the local service.

The default comes from a measurement on 11 December 2026, not a guess. One turn
makes one transcribe request and one speak request. At 390 px, 3.48 s replies
held the page to 17 turns/min (3.59 s per turn); near-instant replies reached
102 turns/min, but only because a script answers with no human pause. A fast
person answering a short question is about 20 turns/min. The default is 40: two
times that burst, more than twice the measured page ceiling, and still a hard
stop below a loop. The ledger is the spend limit; this cap is the burst limit.

Truth status: **covered by a test with a real server.**
`tests/speech-rate-limit.test.js` counts the window, checks the expiry, gets a
429 with `Retry-After` from both routes, and pins the default of 40. On 11
December 2026 the default server allowed 40 `POST /api/transcribe` calls and
refused the 41st with `429` and `Retry-After: 60`, while `GET /` still returned
200. Set `SPEECH_REQUESTS_PER_MINUTE` to change the cap; a value that is not a
positive number leaves the default in place.

## 5. What the app does not do

- It does not store, log or upload recordings after the request.
- It does not send draft items, names, notes or storage contents to any provider.
- It does not clone voices. Replies come from a local Hindi model with a browser
  voice fallback; the reply text is generated locally.
- Reply text is sent to the local speech service at `/api/speak` on the same
  machine, so the voice can be made. That text can contain item names, pack
  sizes and quantities, and the screen says so next to the spoken-reply switch.
  It does not leave the machine, and no supplier or customer receives it.
- It does not provide analytics, crash reporting or third-party scripts.

## 6. Open questions

1. Deletion is implemented for saved records (finding 43), and the unsaved-draft
   policy is now a recorded rule (finding 3; see section 1). If a later build
   adds draft recovery, it needs a new decision, a retention answer and its own
   tests, because it would put unsaved names and notes into storage.
2. The screen states that recordings may be sent to OpenAI, but it does not show
   the retention rule or the remaining budget. A budget readout would make the
   cost limit visible to the operator.
3. No live call has been measured against this cost model in this audit. The
   next check is one consented 30-second fallback call with the ledger read
   before and after, and the OpenAI usage page compared with the reserve.
4. A public deployment needs a written retention answer for transcripts held in
   browser history or screen recordings. This document does not cover those.
