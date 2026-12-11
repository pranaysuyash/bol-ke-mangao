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
- Audio is never stored. The browser holds it in memory for the request only.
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
  call is 0.5 minute × 0.0045 = **USD 0.00225**, that is 225 microdollars.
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
OPENAI_FALLBACK_MAX_CALLS=200
OPENAI_FALLBACK_BUDGET_MICROUSD=45000   # USD 0.045 = 200 × 225
OPENAI_FALLBACK_RESERVE_MICROUSD=225
```

With these values, the ledger stops the fallback after 200 reserved calls or
USD 0.045, whichever comes first. Actual billing is determined by OpenAI, and
the list price can change.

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
