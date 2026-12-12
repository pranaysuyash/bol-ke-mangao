# Scaler × Wispr Flow Hackathon — Round 2

> **Moved here 9 December 2026.** This was the project `README.md` from 28 November to 9 December. It is a dated work log, not the current front page. The current front page is the top-level `README.md`.
>
> Two dated statements below are now out of date. The folder is a Git repository since 9 December 2026, with remote `origin` and the full public history. A public repository exists at https://github.com/pranaysuyash/bol-ke-mangao.

Status (30 November): local prototype with Shruti transcription in Docker and optional OpenAI fallback. A user microphone attempt produced a legible chai-and-salt transcript, but salt is outside the demo catalog and that attempt did not complete an order. Full end-to-end human voice accuracy remains unverified. The local folder has no Git repository; public repository and submission status need separate verification. (Superseded 9 December 2026: see the note at the top.)

## Brief

Build a working voice-first prototype for an Indian user need in one of five themes: public infrastructure and civic services; healthcare access; inclusive education; livelihoods and small business; everyday access for all. Continue the Round 1 idea or choose a new one. The main task must take user input by voice. The invitation also asks builders to use Wispr Flow to dictate requirements, AI coding prompts, README and deck content.

Wispr Flow is a dictation app used during building. Whether the product must integrate a particular voice service is not established by the supplied round-two text; confirm with organizers if needed. Do not confuse Wispr Flow with OpenAI Whisper.

## Submission checklist

- Public GitHub repository, kept public through results or, if shortlisted, through Round 3.
- Docker Compose starts the app with `docker compose up`; exposed port shows the actual main screen, without a .env file or secret keys. List variables with placeholder values in `.env.example`; clearly explain unavailable key-dependent features. The brief asks for approximately 300 or more lines of original hackathon code.
- Public or unlisted YouTube demonstration of the working product, at most three minutes.
- Pitch deck PDF, at most 30 pages and 10 MB, with text explaining problem and solution, users and addressable market, voice/model/API dependencies and cost or availability risks, and launch plan. Claims must match the actual implementation.
- Optional public deployed link, reachable during evaluation; described as a small bonus.
- Check the actual dashboard and submit well before the deadline. Submitted drafts may be returned for correction if automatic link checks fail; once verified the submission cannot be changed. A remaining draft may be submitted automatically at the deadline.

## Deadline conflict

The supplied round-two dashboard and email say 30 November 2026, 11:59 p.m. The public landing page lists 29 November. Time zone is not explicit in the pasted round-two deadline. Verify the live dashboard and time zone with the organizer; target 29 November to reduce risk.

## Decisions and next steps

1. Selected: Bol Ke Mangao, a voice-first restocking draft for an owner-run kirana shop in Patna, under livelihoods and small business.
2. The user successfully dictated the build request with Wispr Flow. Test the prototype microphone and spoken output separately.
3. Validate browser speech recognition and synthesis with real speakers, and check the app starts and shows its main screen without keys.
4. Implement and test the prototype and clean Docker Compose startup. Document actual capabilities, dependencies and limitations.
5. Prepare the public repository, demonstration and deck; review all three together before submitting.

## Sources and evidence

- User-provided round-two email and dashboard text, received 28 November 2026; not independently verified in the authenticated dashboard.
- Public event page: https://hackos.scaler.com/wispr/ (contains an earlier date and older-looking statements about the problem brief).
- Wispr Flow setup: https://docs.wisprflow.ai/articles/3152211871-setup-guide
- Local read-only search found `/Applications/Wispr Flow.app`; installation alone does not establish sign-in, permissions or functioning dictation.


## Run the prototype

With Docker installed and running, execute `docker compose up --build` and visit http://localhost:3000. No `.env` file or API keys are needed. For optional OpenAI fallback, configure the key, explicit enable flag, and call and budget limits documented in `.env.example`. The fallback can send audio to OpenAI only when Shruti returns an empty transcript and the budget permits it. Check the disclosure on screen before recording. To run locally with Node.js 20 or later: `npm start`. Run the deterministic order checks with `npm test`.

Tap Start recording, wait for Listening, speak, then tap Stop recording to send the recording to the speech service. The microphone selector is populated after permission is granted; the input meter should move when the selected microphone hears sound. Compose uses the local Shruti Hindi/Hinglish model by default. Local recognition always requires review and an explicit Use transcript action before changing a draft. The app does not save recordings. The browser must support microphone capture and grant permission. The first image build downloads the pinned model and Python dependencies; subsequent use requires no API key. Recognition quality is not guaranteed: read the displayed transcript and draft. Use the labelled transcript field, including with Wispr Flow, as a fallback. Speech output uses a local tiny-voca-Hindi CPU model in the Docker speech service, with the browser voice as a fallback if local synthesis or playback fails.

The catalog is intentionally limited to chai 100 g and 500 g and chini 1 kg. This is a constrained rule-based parser, not general speech understanding: unsupported phrases ask for a retry. Restocking and multiple separately saved customer drafts live in browser local storage on the current device and origin; customer drafts containing a name or note can be saved even before an item is added; clearing browser data or changing browsers can lose access. Nothing sends an order to Sharma ji or a customer.

Unsaved meaningful drafts, pending clarification and an active recording request a browser leave warning; browsers control whether that warning appears. Malformed restock storage and previously observed changes from another tab block saving rather than overwriting stored data. Current-version tabs use Web Locks to coordinate their snapshot checks and saves where supported; older tabs or browsers without Web Locks do not participate. A persistent warning advises using one tab when Web Locks are unavailable. This is not a database transaction. If a conflict prevents saving, expand “Show draft text to copy” and preserve the current draft before reloading; copy each customer draft separately. This is a manual recovery aid. If a spoken readback fails, review the visible draft and explicitly confirm it before saving. A recording stopped at its limit is placed in the transcript field for review, rather than applied automatically. If the speech service starts slowly, the app retries briefly and offers a manual retry. The screen identifies local voice playback versus browser fallback.

The local HTTP server rejects speech POST requests from foreign browser Origins. This is a local-demo defense, not authentication or a guarantee against hostile local processes. The Compose port binds to localhost; review authentication, origin handling, transport, rate limits, privacy and hosting before internet deployment. See `docs/AUDIT_AND_IMPLEMENTATION_PLAN.md` and `research/EXPLORATION_MAP.md` for evidence and open work.

## Verification and open work — 28 November 2026

- The Round 1 four-turn flow, ambiguous correction, save gate, atomic missing-quantity handling, Devanagari examples, cancellation and unsupported input have automated synthetic checks (`npm test`, Tier 2, S1; the initial ambiguity and Devanagari failures were observed before correction, S2 for those examples).
- In the Codex in-app browser, the transcript flow added 4 and 2 packs, asked which pack on an ambiguous edit, changed only the 100 g row to 3, saved, and restored 3 and 2 on refresh (Tier 4 UI observation using synthetic typed transcripts).
- `docker compose config` succeeds. Docker engine `docker info` did not respond within 8 seconds; `docker compose up --build` remains unverified. Start Docker Desktop's engine, stop any local process on port 3000, then run the Compose command and check the exposed page with no secrets.
- Real microphone transcription, noisy or cut-off audio, multiple speakers/accents, mobile browser/device interaction, and speech output quality remain unverified. The parser has bounded vocabulary and no reliable audio-quality or cutoff detection; a final transcript can misrepresent noisy speech, so the displayed readback must be checked. Test with actual users before claiming accuracy or readiness.
- Next: user voice walkthrough, Docker clean-start check, public repository, video and deck. No deployment or Git mutation was performed.


## Verification update — 29 November 2026

- Docker Desktop 29.8.0 started. `docker compose up --build` built and ran the service; `curl -fsS http://localhost:3000/` returned the app HTML without `.env` or keys, and `docker compose ps` showed the container bound to port 3000. A subsequent rebuild after source formatting also started successfully (Tier 3/S1). This is local, not a fresh remote checkout.
- `npm test` passed after formatting, including the ambiguity and save tests (Tier 2/S1). The transcript-driven browser walkthrough from 28 November remains prior evidence; it is not live speech evidence.
- A text-based 8-page pitch PDF and editable PPTX are in `submission/`; PDF text extraction and visual review were performed. The hypothetical market scenario is not a forecast. The PPTX structural validator passed after using available local Python dependencies; LibreOffice rendered the PDF.
- The signed-in dashboard on 29 November displayed 30 November, 11:59 p.m., and a countdown. The displayed text did not state a timezone; it remains safer to submit early.
- Still open: real-voice demonstration and accuracy checks, a recorded YouTube walkthrough, a public repository and final submission. The demo script is `submission/DEMO-SCRIPT.md`. The local project is not a Git repository; no Git or publishing operation has been performed.

## Voice failure observed — 29 November 2026

During a user attempt in the Codex in-app browser, the UI reported the Web Speech recognition `network` error; no live transcription was produced. The exact network/provider cause is not established. The app's JavaScript and stylesheet returned HTTP 200; the missing default favicon returned HTTP 404. A dedicated SVG icon has been added and verified HTTP 200 after rebuilding the container. Recognition failures now display specific recovery instructions and focus the transcript field. The fallback path was rechecked with a synthetic typed order, and the eight targeted tests pass. None of this establishes that native microphone recognition is working; a successful real-voice attempt or a separately evaluated speech provider remains necessary for the hackathon demo.

## Independent microphone reproduction and local ASR probe

On 29 November, the assistant held the app's microphone in the Codex in-app browser while the Mac played a synthetic Hindi order. The browser returned the same Web Speech `network` error; no order was created. That reproduces the failure but does not prove the cause or real-user recognition. A separate local experiment used the existing faster-whisper-base model and Python environment from another local project on a synthetic Hindi `say` recording. It returned “Sharma ji ke order mein chaay ke 100 gram wale chaar paket likho”; the original order engine rejected this, then passed a regression check after narrowly normalizing `chaay` and `paket`. This local ASR probe is not integrated into the app or Docker and does not establish real microphone, other-accent, noisy-audio, or portable-setup performance. No audio was sent to an external transcription provider during the local model experiment.

## Speech output quality follow-up — 29 November 2026

At the time of this earlier investigation, output used `SpeechSynthesisUtterance` with `lang = hi-IN` and no explicit voice or neural model. Its source replies are largely Romanized Hindi, which may be pronounced poorly by a Hindi voice. Mac voice inventory includes Hindi Lekha and Indian English voices; the browser's actual selected voice has not been established. Voice quality has not been evaluated or accepted.

Candidates for a bounded comparison include Kokoro-82M, whose own voice list includes Hindi and warns that non-English language support may be thin: https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md ; and Piper's Hindi Pratham voice, whose ONNX file is approximately 63.5 MB: https://huggingface.co/rhasspy/piper-voices/tree/main/hi/hi_IN/pratham/medium . Its voice model card lists the training dataset as CC BY-NC-SA 4.0; review model and output rights separately before distribution or commercial use: https://huggingface.co/rhasspy/piper-voices/blob/main/hi/hi_IN/pratham/medium/MODEL_CARD . At that earlier stage, no candidate had been integrated or auditioned. Compare matched short Hindi/Hinglish replies for clarity, naturalness, number pronunciation, latency, Docker portability, model size and license; retain on-screen replies and a graceful fallback. Independently fix and validate speech input, which is a separate unresolved browser service failure.


## Local recognition update — 29 November 2026

The microphone uses browser MediaRecorder and posts audio to the app server, which forwards it within Docker to a local faster-whisper-base (CTranslate2 int8 CPU) service. The pinned model revision and package version are in `asr/Dockerfile`; the first build downloads model weights and Python packages. There is no credential requirement, but the first build needs network and disk space. Audio is handled in memory, with a maximum 30-second capture and 8 MB request; failures do not create orders. The service does not expose a host port. Browser microphone access and compatible MediaRecorder remain necessary.

A synthetic clean Hindi two-pack recording submitted through the Docker HTTP endpoint transcribed and was converted into the expected 100 g × 4 and 500 g × 2 by the shared order engine after an S2 correction for the observed “liko” spelling. An independent Codex-browser microphone recording of a synthetic speaker was garbled; the engine rejected it without modifying the draft. Malformed audio and digital silence produced explicit 422 errors in integration tests. This does not establish recognition quality for real speakers, noisy shops or supported phones. At that stage, spoken replies were still system/browser TTS. See the current TTS update below.

Test commands: `npm test`; with Docker running, `node --test tests/integration/*.test.js`. To reproduce, `docker compose up --build` then visit the app and allow microphone access.

A second Codex-browser speaker-to-microphone synthetic test after rebuilding also produced a garbled multilingual transcript, which the order engine rejected. The browser microphone-to-local-service connection therefore ran, but accurate live transcription remains unproven. Do not describe the microphone flow as demo-ready until a representative voice succeeds end to end. Synthetic typed transcripts, direct audio-file transcription, and live microphone observations are separate evidence.

## TTS research and auditions

See [TTS references and evaluation](research/TTS_REFERENCES_AND_EVALUATION.md) for the screenshot, source-checked candidates, matching Kokoro and tiny-voca clips, and remaining listening checks.

## Local Hindi TTS update — 29 November 2026

Docker now builds the pinned [RL10x/tiny-voca-hindi](https://huggingface.co/RL10x/tiny-voca-hindi) Q8 CPU model and Hindi normalizer into the local speech service. Its model is licensed CC BY 4.0; the image retains the upstream LICENSE and NOTICE. The first build needs network access for the model and source dependencies. No API key is needed. Known application replies are converted to Devanagari for synthesis; unknown wording or a synthesis/playback failure falls back to the browser voice. Displayed replies and the order engine remain independent of audio.

Kokoro Hindi and tiny-voca were both synthesized locally on matched example phrases. Tiny-voca is the provisional choice for its small Hindi-specific model and CPU footprint, not an established winner in naturalness. No independent human listening evaluation has been performed. The speech endpoint produced WAV audio, automated integration checks passed, and the browser transcript walkthrough showed the 4/2 draft and readback status. The browser walkthrough does not establish that an independent listener heard or understood the reply. Representative microphone recognition and noisy-shop testing remain open. The model's first build requires network; node-only startup without the speech container uses the browser fallback.


## Customer-order option — 29 November 2026 (historical; superseded below)

Restocking remains the default and retains its original storage key. The separate Customer order option keeps one customer draft on this browser and device, with optional typed or dictated name and note fields. The existing catalog, transcript/microphone order parser, ambiguity clarification, readback and explicit save rules apply. Switching modes preserves in-session edits and pending clarification; saved customer data uses a separate key. Saving an updated customer draft replaces the previous saved customer draft. Neither mode sends anything. Customer details are entered in their labelled fields: the order parser does not extract names or delivery notes from free-form speech. This is a local demo, not a multi-customer order book; browser data clearing can remove saved drafts.

A synthetic transcript browser test on an isolated 127.0.0.1 origin entered a name and note, added 100 g × 4 and 500 g × 2, requested an ambiguous correction, verified no change and disabled save, clarified 100 g to 3, saved, refreshed, and restored the name, note and 3/2 items. The restocking mode remained the default and showed an independent empty draft on that test origin. This is Tier 4 UI evidence for typed transcripts, not representative microphone or human voice accuracy.

## Multiple customer orders and spoken details — 30 November 2026

Customer order mode now has a list and New order button. Each order has a distinct local ID; saving changes only the selected order. Unsaved orders remain available during the current page session but are lost on reload. Saved orders live in browser localStorage and can be lost if browser data is cleared. The previous single customer-draft key is read as a legacy order and preserved; on the next successful customer save, the list is written to a new key. Invalid stored data or another tab changing the list blocks a save instead of overwriting it. No delete or send feature is provided.

The same microphone and transcript handler accepts explicit commands such as “customer ka naam Anita”, “ग्राहक का नाम अनीता”, and “note kal subah lena hai”. Details appear in editable fields and should be checked against the transcript before saving. Names and notes are captured as separate commands; combining a name, note and item into one natural sentence is not supported. Transcription quality for real users remains unverified.

Automated tests cover separate records, legacy preservation, invalid storage, Hindi and Hinglish metadata commands, and existing ambiguity and no-send behavior. A browser walkthrough on the isolated 127.0.0.1 origin showed the prior synthetic Anita draft and created a separate Ravi draft using typed simulated transcripts for name, note and items. Docker Desktop stopped during a browser reload. After restarting the existing containers, a fresh browser tab on the same isolated origin restored both the migrated Anita order (3 and 2 packets) and the new Ravi order (2 packets, with its note). This is typed-transcript UI evidence, not a live speech recognition test.

A separate synthetic audio probe used the local TTS endpoint to generate “ग्राहक का नाम अनीता” and “नोट कल सुबह लेना है”, then submitted each WAV to the local transcription endpoint. faster-whisper returned “Grahaka na Manita” and “Nautical Subha lena hai”, respectively. Neither is a supported explicit metadata command. This demonstrates a speech recognition failure for these synthetic samples, not real-speaker accuracy. The app should reject them instead of guessing a customer name or note; use the transcript or editable fields until recognition is improved and checked with representative speakers.

## OpenAI transcription — 30 November 2026

The speech container uses `gpt-transcribe` at OpenAI's audio transcription endpoint when `OPENAI_API_KEY` is set. Microphone audio, including any spoken customer details, is sent to OpenAI and API usage can incur charges. A notice appears in the app. The server validates and converts recordings to mono 16 kHz WAV first; it rejects empty, quiet, malformed, and overlong recordings. No customer order or transcript is logged by the service. If the provider fails, the app reports an error and leaves the draft unchanged; the transcript field remains usable. Without a key, Compose and the main screen still start with local faster-whisper-base transcription, whose accuracy is known to be limited. Spoken replies continue to use local tiny-voca with browser fallback.

Set `OPENAI_API_KEY` in the shell used to run `docker compose up --build -d` or use a local untracked Compose env file, for example `docker compose --env-file ../.env.local up --build -d` on this workspace. Do not commit the key. Running Compose again without the key can recreate the service in local mode; check the on-screen provider notice. The web port binds to 127.0.0.1 to avoid exposing the paid speech endpoint to the network.

**Evidence:** 19 unit tests and four integration tests passed. The app endpoint with OpenAI successfully transcribed synthetic Hindi clips for “ग्राहक का नाम अनीता”, “नोट कल सुबह लेना है”, and “ग्राहक का नाम रवि”; the browser then accepted the exact returned name and note transcripts into their fields. A browser microphone test playing synthetic speech through the Mac speaker returned “No clear sound detected”; this did not establish successful live-microphone capture or representative real-user accuracy. Earlier direct provider tests used two additional synthetic clips. Five short provider requests were successful; the API returned duration usage of two seconds for each of the first two. No customer recordings were used in these experiments. Test real speakers and noisy conditions before claiming microphone reliability.

Source: https://developers.openai.com/api/docs/guides/speech-to-text

## Microphone capture update — 30 November 2026

A normal tap previously released the button before microphone initialization and reproduced “Hold the button until you finish speaking”. The control now starts on one tap and stops on the next, with a selectable microphone and input meter. The permission/startup request can be cancelled; draft switching and saving are disabled while recording. Recordings still use the configured speech service and the on-screen provider notice describes whether audio is sent to OpenAI.

Browser verification on an isolated 127.0.0.1 origin: one tap entered Listening, the built-in MacBook microphone was selected and the meter showed nonzero input; a recording without clear speech was rejected. Separately, synthetic clips were played into the existing BlackHole virtual audio device, selected in the app: the actual MediaRecorder, app upload, OpenAI transcription and parser filled customer name “अनीता”, note “कल सुबह लेना है।” and 100 g chai × 4. The draft was saved and restored after refresh. This is browser-level synthetic virtual-device evidence, not real-person speech or a successful physical speaker-to-microphone test. The built-in microphone's input meter showed a signal, but a separate synthetic speaker attempt did not produce clear speech.

`npm test` passed 19 checks; `node --test tests/integration/*.test.js` passed four. OpenAI transcription usage applies to recorded speech. To try a real microphone, choose the built-in or intended device, tap Start, wait for Listening, speak, and tap Stop; check that the input meter moves and review the transcript.

### Hindi command handling — 30 November 2026

For simple `quantity packet product` clauses joined by “aur” or “and”, the engine identifies product names outside the catalog, reports them and leaves the entire draft unchanged. The observed “चार पैकेट चाय और तीन पैकेट नमक” is one example, not a salt-specific rule. While awaiting clarification, unexpected words, joined clauses and extra quantities do not complete the pending change. Speech uses a safe generic message if an unfamiliar name cannot be converted by the local voice front end, while the screen shows the identified name. This remains bounded pattern matching, not general language understanding; unknown structures are rejected without changes. Salt remains outside the catalog.

When recognizable speech contains no catalog item or order, the app now says “Koi order samajh nahi aaya” and asks for the pack and quantity, instead of implying that no speech was heard. The transcript remains visible and the draft is unchanged. This does not change audio capture or recognition. The observed non-order transcript was verified through the browser transcript field, and the new wording is supported by the local Hindi speech front end.

The live UI showed the transcript “क्या बोलके मंगाना है, जल्दी से बता दो।” in restocking mode, which contains no catalog item or quantity and cannot safely be converted into an order. Separate targeted checks reproduced rejection of valid everyday Hindi phrasing and quantity-before-pack speech. Normalization now accepts a bounded set of common Hindi words, and a quantity preceding a pack is assigned only when exactly one quantity and one pack are present. Explicit customer name or note commands in restocking mode now instruct the user to select Customer order; they do not modify either draft. The regression failed before the fix and passed afterward, including an ambiguous multiple-pack negative case. An isolated browser transcript test added 100 g chai × 4 and showed the mode guidance without changing the item. The user's own human speech has not been revalidated against this build.

### Empty transcription recovery — 30 November 2026

During a real-user attempt the recording passed the sound-level gate, but the transcription service returned no text. The recording was not retained, so the cause and whether local recognition would recover that specific utterance are unknown. When OpenAI returns an empty transcript, the service now tries the existing local Whisper model once. If it returns text, the UI places it in Last heard and the editable transcript field; the user must review it, select the correct draft type, and press Use transcript. This prevents an uncertain local guess from changing an order automatically. Provider errors and a second empty result still leave the draft unchanged. No recording is persisted. Revisit if real-speaker recordings show that the local model does not improve recovery; the change does not establish a successful human microphone test.

The pure fallback decision has tests for primary success, empty primary with local recovery, and empty results from both models (`python3 -m unittest discover -s tests -p test_transcription.py`). The first test run failed because the recovery path did not exist; it passed after implementation. Docker integration tests still verify malformed audio and digital silence are rejected.

### Built-in microphone retest — 30 November 2026

After the user resumed testing, synthetic Hindi audio was played through the MacBook Pro speakers while the app recorded from “Default - MacBook Pro Microphone (Built-in)”. In the browser, three separate recordings produced the customer note “कल सुबह लेना है।”, 100 g chai × 4, and customer name “अनीता”. Saving the test customer draft on the isolated 127.0.0.1 origin and refreshing restored all three values. This establishes a speaker-to-physical-microphone path for these synthetic clips, not a controlled test with a human voice, different accents, background noise, or another device. The microphone sends audio to OpenAI when configured; review the recognized values before saving.

### Customer commands amid extra speech — 30 November 2026

The customer-detail parser can extract one explicit name or note command from a longer transcript when punctuation provides a clear boundary. It rejects multiple commands, unbounded mixed speech with preceding context, and ambiguous commas within notes instead of guessing. Simple unpunctuated commands still work. This deterministic rule cannot identify the speaker or guarantee that a transcribed command was addressed to the app; users must review name and note before saving. It does not resolve arbitrary background noise or speech recognition errors.

Regression tests first reproduced the original beginning-of-transcript failure and a separate comma-boundary failure, then passed after the fix. In a browser on the isolated 127.0.0.1 origin, synthetic phrases with words before and after the command were played through the MacBook speakers and captured by its built-in microphone. OpenAI transcribed the name phrase with comma boundaries; the app extracted “अनीता”. A separate note phrase produced “कल सुबह लेना है” without the closing courtesy phrase. A typed transcript containing two customer commands was rejected and left the fields unchanged. These are controlled synthetic speech checks, not an accuracy claim for live speakers or noisy shops. The isolated draft was not saved.

### Local-first speech and optional cloud fallback

Docker uses local recognition by default even if an OpenAI key is present in the shell. The app asks you to review recognized text before it changes a draft. An operator can enable automatic OpenAI fallback for empty local transcripts by setting `OPENAI_FALLBACK_ENABLED=1`, providing a key and configuring all three positive limits in `.env.example`. An enabled deployment discloses that the recording may leave the device.

The speech service reserves one call and the configured estimated cost before sending a recording. The SQLite ledger persists in the Compose project's `speech-budget` volume across container restarts or replacements. A missing or unwritable ledger location blocks cloud use. Timed-out calls stay charged against the allowance. Choose a conservative reservation for a 30-second recording. This is an app-side estimate and covers only requests made through this ledger. Actual billing is determined by OpenAI.


## Shruti verification — 30 November 2026

The Docker speech service now uses the public [Udgam Labs Shruti model](https://huggingface.co/udgamlabs/Shruti) with the [publisher's Cactus CLI distribution](https://github.com/udgamlabs/shruti/blob/main/examples/transcribe.sh). The build verifies the engine and model SHA-256 values. Linux ARM64 was exercised locally. The build also selects a published AMD64 binary, which remains unverified here. Shruti uses a request-scoped temporary WAV that is removed after inference. A native CLI probe succeeded with Docker networking disabled. Current fallback behavior is described in Run the prototype above, superseding earlier provider descriptions below the original run instructions.

The internal Spinder evaluation motivated the trial. Bol Ke Mangao uses public model artifacts and its own integration. In the local Docker API, Shruti returned more legible Hindi on three existing human conversational clips than the older faster-whisper results, but it still confused words and numbers. This was a qualitative probe of three clips. Synthetic Hindi audio exercised the two-pack clarification path, including the mixed-script reply `सौ gram वाला`. Another synthetic line turned `चाय` into `5`; the parser left the draft empty. Keep transcript review, and check pack sizes and quantities before saving. Live microphone and real shopkeeper accuracy remain open.

## Audit inventory and Phase 9 — 11 December 2026

The owner asked for a complete inventory of the audit, a first-principles review
of every item, and a dependency-aware plan. The register in
`docs/AUDIT_BACKLOG.md` was read end to end against the live code. Seven new
findings came out of it (99–105): the on-screen quantity reply still asked for a
save after the badge had changed; the typed customer-name path kept the device
copy, so the saved word could come back while the name was unsaved; a repeating
answer still forced a readback; the device copy is in memory only; the local
speech route has no request cap; `PORT` is not validated; and the delete-and-undo
browser fixture has never been run.

Fixed in the same pass: 99, 100 and 101, plus 96 closed by one rule — a readback
confirms a change, so a turn that leaves the rows equal to the draft keeps the
saved word and does not block Save. The reply is still spoken, so no voice
default changed. `dropDeviceCopy()` is now the single rule for a typed or spoken
name change. Suite: 135 pass, 0 fail. The changed replies and the badge were not
viewed in a browser.

Open and recorded: 98/102 (one saved copy per record, `{rows, name, note}` in
memory; no storage migration needed), 44 (stop control for a spoken reply), 103
(request cap; the cap value is an owner decision), 104 (`PORT` guard), 105 (run
the delete-undo fixture). The full index is §8 of the backlog; the plan is
Phase 9 in §4–5.

Follow-up, 11 December 2026: the device copy left the draft state. `savedRows`
travelled through every spread in `engine.js`, `app.js` and `customer-orders.js`,
but it records what storage holds, not what the draft is. It now lives in
`public/device-copy.js`, one entry per record (keyed "restock" or a customer
`uid`), and `processCommand()` and `setRowQuantity()` take it as a `deviceRows`
argument. The rule that a name or note edit drops the copy is now one call,
`deviceCopies.forget(uid)`, used by the typed and the spoken path. A save writes
the copy, a load fills it, a delete removes it, undo restores it and delete-all
clears it. Suite: 137 pass, 0 fail. The page was not opened, so the badge was not
viewed.

Page evidence for the badge — 11 December 2026: one before/after pair at
390 × 844 CSS px (DPR 2, headless Chrome) of the ambiguous-answer step. The
before page served `public/` from `HEAD` (`bac3a4a`); the after page served the
working tree. Both pages loaded the same saved draft (`chai 100 g × 4`) and ran
the same typed commands (`chai 4 packet`, then `100 gram`). The reply was
`100 gram chai ke 4 packet.` on both. The badge read `NOT SAVED` before and
`SAVED ON DEVICE` after. The review control also disappeared after, because the
rows did not change (96), so the reply and the card sat 18 px higher. The
measurement and the crop are in `docs/evidence/badge-answer-step.md`; the images
are `badge-answer-step-{before,after,compare}-mobile.png`. Spoken replies were
off, and the commands were typed, not spoken.

Finding 96 settled — 11 December 2026: one rule. A readback confirms a change. A
turn that leaves the rows equal to the draft still speaks its reply, so the user
hears `100 gram chai ke 4 packet.`, but it sets no readback and does not block
Save. Pressing Save then writes the same rows again; that is idempotent and the
storage snapshot guard still applies. A readback that is already open from an
earlier change stays open. Four cases now sit in `tests/engine.test.js`; suite
138 pass, 0 fail. The page pair in `docs/evidence/badge-answer-step.md` shows the
review control absent and Save enabled at that step.

## First-principles pass on 102–105 — 11 December 2026

Owner asked to settle the four open Phase 9 items from first principles, with
docs, tests and research. All four are closed.

- **102, 98 — the copy is the whole record.** `public/device-copy.js` now keeps
  `{rows, name, note}` for a customer order and `{rows}` for the restock draft.
  `read()` and `written()` clone, so no caller can move the copy that the badge
  compares (the concurrent lab lane called this gap INF-01). `engine.js` exports
  `recordMatches()`; `withRows()`, `setRowQuantity()` and `withCustomerField()`
  use it. A name or note edit is compared, not forgotten. No storage migration:
  the stored bytes already hold the name and note. Page check at 390 px: a saved
  record (Anita) loaded `SAVED ON DEVICE`; typing `Ravi` gave `NOT SAVED`; typing
  `Anita` back gave `SAVED ON DEVICE` with no save; saving `Ravi` gave
  `SAVED ON DEVICE`, `Ravi · Saved` and `Ravi` in storage.
- **103 — request cap.** `createSpeechLimiter()` gives each speech route its own
  rolling 60 s window, default 40, set by `SPEECH_REQUESTS_PER_MINUTE`. A refusal
  is `429` with `Retry-After`; the page is not capped. Documented in
  `.env.example` and `docs/PRIVACY_AND_COST_POLICY.md`. Test:
  `tests/speech-rate-limit.test.js` (window, expiry, per-route count, HTTP 429).
- **104 — `PORT`.** `resolvePort()` accepts a whole number 1–65535 and treats an
  empty value as 3000; the start path prints one line and exits 1 otherwise.
- **105 — delete and undo.** The fixture ran once in headless Chrome at 390 px.
  Delete, undo, expiry, a click on the hidden undo, arm/cancel and arm/confirm all
  matched the recorded rule. Step table and limits:
  `docs/evidence/delete-undo-run-2026-12-11.md`.

Suite: 142 pass, 0 fail. Not done: 44 (stop control), 97 (two-tab badge), 9 and
26, and the external gates.

Page check and capture pair — 11 December 2026: one saved order (Anita) at
390 × 844 CSS px. Typing `Ravi` gave `NOT SAVED`; typing `Anita` back gave
`SAVED ON DEVICE` on the working tree but `NOT SAVED` on `HEAD` (`bac3a4a`),
which is the pair. The quantity reply followed the badge in both directions
(4 → 7 asked for a save; 7 → 4 said the draft matches again). The no-change
answer `chai 100 gram 4 packet` kept `SAVED ON DEVICE`, hid the review button
and left Save enabled; pressing Save wrote the same rows. The answer was typed
into the transcript field, not spoken, and spoken replies were not measured.
Record: `docs/evidence/badge-name-revert-step.md`.

## Finding 44 settled — 11 December 2026

A spoken reply no longer locks the screen. One `Stop the reply` control sits under
the reply text and shows only while a reply plays. A stop ends the audio (or the
browser voice) and finishes the turn as not played, so the readback stays open,
the review control appears and Save is reachable. The status line says
`Reply stopped. Review the draft on screen and confirm below before saving.` The
12 s watchdog stays as a backstop.

Tests: `tests/voice-errors.test.js` (the stopped line, and that it differs from a
failed player), `tests/readback.test.js` (a stop leaves the review open and the
review still closes it) and `tests/static-marks.test.js` (the control lives in
the reply block and hides when nothing plays). Suite: 145 pass, 0 fail.

Page run at 390 px with `/api/speak` stubbed to hang: while playing the stop
control showed and Save was disabled; Stop returned the screen, showed the
review control and enabled Save; review then Save stored the new quantity. Not
checked: a real WAV, the browser voice, a real keyboard or screen reader, and
the 12 s watchdog. Record: `docs/evidence/reply-stop.md`.

## Device-copy wiring on the page — 11 December 2026

The copy module had unit tests and static wiring checks. One headless Chrome run
at 390 px exercised the wiring itself: a seeded saved order (Anita, `chai 100 g ×
4`), a name edit to Ravi, Save, a reload, a quantity edit 4 → 7 and back to 4,
and a name input with the stored value. The badge and the chip followed the
content at every point: `SAVED ON DEVICE` on load, `NOT SAVED` after the name
edit, `SAVED ON DEVICE` after Save and after the reload (the copy was rebuilt
from storage with no write), `NOT SAVED` at 7, and `SAVED ON DEVICE` back at 4.
The same-name input left the record saved. No script errors; six 503s came from
the switched-off speech services. Record: `docs/evidence/device-copy-wiring.md`.
Not checked: a real keyboard, a screen reader, two tabs.

## Copy wiring seam and tests — 11 December 2026

The save, reload and name-edit wiring for the device copy was only checked by a
regex on `app.js`. Those three decisions now live in `public/copy-sync.js`, and
the page calls the same functions the tests call:

- `savedCopy({mode, state, customer})` — what a save writes. A customer order is
  `{rows, name, note}`; a restock draft is `{rows}`.
- `seedCopies(copies, {restockSaved, restockState, customers})` — rebuilds every
  copy from the records just read from storage. A record that was not on the
  device gets no copy.
- `editCustomerField(copies, order, field, value)` — a typed name or note
  compares with the copy of that record.

`tests/copy-sync.test.js` covers five cases: customer save shape, restock save
shape, reload rebuild (including a restock draft that was never saved), a typed
name off and back to the stored value, and an order with no copy. Suite: 150
pass, 0 fail. Page re-check at 390 px after the refactor: load, name edit, save,
reload, quantity 4 → 7 → 4 all gave the expected badge; no script errors.

## Stop control against real audio — 11 December 2026

The stop control was checked with a real WAV, not a hanging request. A speech
stub on port 3113 returned a 3.48 s WAV from `POST /speak`; the app server
proxied it on `/api/speak` and the page played it. The audio element advanced
from 0.00 s to 0.76 s. Stop paused it at 0.76 s, `ended` stayed false, and the
clock did not move again 1.5 s later. The status line read `Reply stopped.
Review the draft on screen and confirm below before saving.`, the review control
appeared and Save was enabled.

The browser-voice fallback was checked with `/api/speak` returning 500 and a
recorder in place of `speechSynthesis`: `speak` was called once, Stop called
`cancel` and no second `speak` followed, and the turn resolved as not played.

No sound was heard: the headless browser has no speakers, so playback was read
from the audio clock. Record: `docs/evidence/reply-stop-real-audio.md`. Image:
`docs/evidence/reply-stop-real-audio-mobile.png`.

## Two tabs against one saved record — 11 December 2026

Finding 97 was measured with two tabs on the same order (Anita, `chai 100 g × 4`).
Tab A changed the quantity to 6 and saved. Tab B did not react and still read
`SAVED ON DEVICE` with 4 while the device held 6. When B set its quantity to 6,
which now equals the device record, it read `NOT SAVED` because its copy was
old. B's save was refused by the snapshot guard, the draft stayed on screen and
storage did not change. So the badge goes stale in both directions, and the
write guard prevents loss.

No `storage` listener exists in `app.js`. Options are recorded in the backlog row
97 and in `docs/evidence/two-tabs-stale-badge.md`: (A) rebuild the copy on a
storage event when the tab has no unsaved work and show one honest line
otherwise, (B) the same check on focus only, or (C) keep the guard and document
the word. Recommendation: A. Decision open.

## Execution batch and ChatGPT finale review — 12 December 2026

Council 3 plus the comprehensive reconciliation (backlog §9–§10) found that a
first `storage` listener had landed in the dirty tree and was harmful
(finding 110: it read `(null, null)`, nulled the snapshot guard, and wiped
every device copy). Executed locally, no Git mutation: the listener was
replaced by Option A through the canonical helpers — a pure
`storageRefreshPlan()` decision in `copy-sync.js` (ignore / notify / rebuild,
gated on busy, recording, unsaved work, and a pending undo), re-reads via
`readCustomerStorage`, and rebuilds copies with `seedCopies`. The provider
line moved out of the collapsed help disclosure so the audio destination is
visible before recording (112). Owner-sent hand-off added (114): prominent
copy-draft-text, download of saved records, and import through
`parseSavedDraftExport` validation under the draft lock; the app still sends
nothing. Speech fixes: `/api/speak` client timeout aligned past the server's
25 s upstream (118), readback watchdog re-arms when playback starts, and a
reason-only in-memory fallback counter sizes finding 74 (119). Tests:
failing-first (S2) for the plan, counter, and export parser, then green —
suite 167 pass / 0 fail after three independent-review rounds (Block →
Ship-with-fixes → verified; import rollback, two-phase watchdog, play()
guard, and adopt-sync fixes). Headless Chrome at 390 px confirmed the provider
line and hand-off controls render; two-tab runtime behaviour, real microphone
speech, and import/export clicks were not driven, so finding 97 stays open
until the two-tab rerun.

The owner-pasted ChatGPT Grand Finale review (public-build estimate Round 1
67 / Round 2 65) was reconciled against this tree in backlog §10: its
finding-44 and finding-68 claims are stale against the local tree (both
corrections recorded), its HF-04/HF-05 grammar limits were probe-confirmed
against the live engine (safe rejection, draft unchanged), and its
competitor claims for Bizom × SquadStack and Paisa AI were web-verified.
New findings 120–125 record the off-script testing, market-sizing, and
positioning gaps. `docs/evidence/finale-scorecard-2026-12-13.md` is the
compact judge-facing evidence summary. No commit, push, publication, or
submission was performed; the freeze (T3) still needs explicit authorization.

## 12 December 2026 (afternoon) — Council 4: voice pipeline, data correctness, NER

The owner asked for a council on the whole voice pipeline, data correctness
of inventory entries, and the NER path. Seated through `council-orchestrator`
(same canonical persona source and fingerprint as Councils 1–3; index passed
the freshness gate): Lead `PER-0052` Test Architecture Engineer, seats
`PER-MOBAPP-0065` (speech), `PER-0786` (NER), `PER-950995` (data), and
`PER-0144` (skeptic). Each seat ran as an independent read-only analysis
with its own evidence slice. The tree moved during the review — the
hands-free voice batches (§13–§15) landed mid-council — so the council
entry pins a snapshot boundary; final snapshot: suite 178 pass / 0 fail,
Python 3 pass.

Verdict: the correctness spine holds at every tier reachable without people
and browsers. The finding-110 replacement is correct at Tier 1+2 (pure
`storageRefreshPlan()`, gate on `hasUnsavedWork` + pending undo, wiring pins
fail on the pre-fix tree); T8 import cannot persist a hybrid state; the
invariant "stored record == device copy, badge word == `recordMatches`"
holds on every write path traced; zero wrong mutations across 5 engines ×
50 clips; §10.2 rows 3–7 reproduce. New findings 126–139 are filed in
backlog §2.11: five evidence-currency defects (the benchmark record
contradicts its own artifacts; §10.2/demo drift from the "bhaiya" filler;
the map's stale 97 claim — corrected in this pass; the scorecard's pinned
mid-day count — currency note added in this pass; the missing T2 capture),
four S2-sized code defects (duplicate `changed` key; relative-pack answer
discards an extra spoken quantity; unguarded Devanagari input map, which
would make a 4th SKU assert a falsehood to Hindi speakers;
`voiceNavigation` phrase matching inside dictation), and the transcribe
abort window. Council Decision: evidence-currency batch first, then the
four failing-first fixes, then the owed Tier 4 (two-tab rerun, driven
import round-trip, restock-residual capture); Maya stays a research
candidate for OD-G pending the T4 human phase, a latency run, and a
Docker-contract fit — the same-day Research Council (§15) reached the same
gate from its own ranking. Full record: `docs/DESIGN_COUNCIL.md`, Council 4.
Review and record only; no code, test, or asset changed by the council.

## 12 December 2026 (evening) — comprehensive reconciliation, OD-K, and the CX recovery arc (T29)

The owner directed the next product step after reading the catalog-reject
replies: rejects should end in an active ask ("add kar dun" type), and
recorded speech should build the inventory with the schema designed
deliberately. Recorded as owner decision OD-K (backlog §17.1) with three
agent recommendations distinguished from the owner's words
(capture-and-confirm, tombstones, noted-rows timing as sub-decision B).

Comprehensive reconciliation (backlog §17): one finding-ID collision found
and resolved — §16 had assigned 126 without seeing §2.11's Council-4 block;
renumbered to 155 in place with provenance notes in both citing files; the
§2 register owns IDs, chronicle sections do not assign them. New findings
156–158 filed (§2.12): reject classes dead-end; customer out-of-catalog
requests are lost entirely (noted-row fork); the catalog is not
runtime-mutable and has no tombstone rule (structural root). New tasks
T29–T33 with the dependency-aware Batch CX (T29 → T32 → T30 ∥ T31 → T33)
and reconciled totals (158 findings: 99 closed, 59 open).

Implemented T29 (authorized first unit): every reject class now ends in an
active, true ask — no-item gains "Screen par list check karein" + the
no-change guarantee, unexpected-word gains the guarantee, multi-clause gains
"Ek ek samaan boliye.", save-refusal gains "Draft save karo kahiye.". The
out-of-catalog class deliberately keeps its verdict: its "Add kar dun?" ask
ships only with the flow that answers it (T30+T32) — an ask must never
promise an unbuilt flow. S2: failing-first fixtures in `tests/engine.test.js`
("finding 156"), all changed strings held in the `tests/speech-text.test.js`
voice-coverage list, suite 179 pass / 0 fail. Docs updated in the same pass:
backlog §2.12/§16/§17, worklog, reviews-record renumber note.

## 12 December 2026 (late) — whole-session reconciliation (§19) and the unfiled-observation sweep

Re-ran the comprehensive §1–18 process over this session's entire body of
work (Council 4, OD-K, the collision, T29, every seat and Lead observation),
not only the last exchange. Three structural conflicts found and resolved:
(a) the parallel session's second reconciliation was also numbered §17 —
renumbered to §18 with a supersession banner; (b) its totals and open-table
still used the pre-renumber "126 = basket finding" (corrected by banner, not
by editing its body — it is 155); (c) its "112 … Tier 4 screenshot" closure
is contested by finding 153 (no capture artifact exists, verified twice) —
code half Done, evidence half Open. Session-scope completeness sweep filed
findings 159–165 (§2.13): the silent pending-absorption (159) and
save-tolerance asymmetry (161) were re-probed live after correcting this
session's own badly designed first probes; the egress-disclosure gaps (160:
browser-vendor path missing from the demo sentence; Wispr Flow absent from
the privacy policy), the T6 counter read-point (162), the unit-blind
recovery formatter (163, folded into T32), the voice-errors cohesion drift
(164), and the contract/vocabulary sharp edges (165) complete the session's
own reports. New tasks T34–T36; T6 and T32 criteria amended. Reconciled
totals: 165 findings — 99 closed, 66 open. Suite at close: 183 pass /
0 fail node, 3/0 Python. No Git mutation; §19 owns current truth, §17/§18
are dated inputs.

## 12 December 2026 (evening, second batch) — the Batch A remainder + CX small units, executed

Executed the executable remainder of Batch A plus the CX small units in one
coherent S2 pass (failing-first throughout, suite 190 pass / 0 fail at close):
finding 127 (the shadowing `changed: true` literal — Council 4's own defect —
deleted with its fixture), 128 (relative pack answers now refuse an extra
spoken quantity), 130 (mode words exact-match only, so "customer order mein
do packet chai likho" reaches the parser; mode-switch nav dropped while a
clarification is pending), 159 wording half (an answer about a different item
during a pending is acknowledged in words — "Pehle chai batayein. Phir chini
batayein." — never silently absorbed), 161 (`kripya` passes the save gate),
T35 (the demo boundary sentence names the automatic browser-vendor path, and
the privacy policy now discloses both the browser recogniser and Wispr Flow
as egress routes), T36 (repo-map rows for the speech-support modules with the
164 cohesion note and 165 contract edges), and 126 (the benchmark record
gains the full-artifact addendum: 50 clips, OpenAI 17 > Maya 15 > Shruti 7
exact, staleness corrections, research-candidate conclusion).

The 145 re-pin probe surfaced a material discovery: multi-product with
explicit pack sizes per clause now applies atomically — landed by the
parallel grammar batches after §13 was written — so §10.2 row 3, the §13
"multi-product unsupported" line, and the demo script's boundary sentence
were stale. The demo sentence was corrected the same pass; a dated re-pin
addendum now sits under §10.2; the count-first, out-of-catalog, negation,
relative-add and voice-remove forms still safe-reject. Register rows 126,
127, 128, 130, 161 marked Done; 131 and 159 partly done with the owed halves
named (freeze re-pin; queue-and-apply inside T30). T32's entry condition is
met. No Git mutation performed.

## 12 December 2026 (evening, third pass) — brand-name vocabulary explored and documented (finding 166)

The owner asked whether brand names ("tata tea" etc.) had been tested — they
had not, anywhere in the repository. A ten-form live battery (brand-before-
item, brand with the tea→chai synonym, Devanagari टाटा चाय, brand-after-item,
possessive, multi-product with brands, brand-only, lipton) shows every form
safe-rejects with zero wrong mutations, in two classes: half-recognized
(the item alias matches but the unknown brand token fires the guard, and the
reply never names what failed) and unmatched ("salt" is not a namak input
alias even though "sugar" is a chini alias — an asymmetry in the same table).
Documented in backlog §2.14 (finding 166) and the exploration map: design
options are brand-as-input-alias through T32's schema (recommended) or
brand-as-SKU (only if T23 shows brand-level stock tracking), both gated on
T23 brand capture; the T22 corpus must gain brand rows; a class-(b) wording
improvement (name the unrecognized token) is noted as a candidate for the
next reply-wording unit. Explore-and-document scope only — no code changed.

## 12 December 2026 (evening, fourth pass) — deterministic/probabilistic/generative frontier mapped (finding 167)

The owner asked to evaluate and explore the deterministic, probabilistic and
generative surfaces and opportunities, and document all of it. Surveyed every
pipeline stage (capture, transcribe, understand, mutate, persist, reply) at
Tier 1 with recorded benchmark citations (§12, §15, the ASR and TTS evidence
records). Structural result: every decision the app acts on is rule-
deterministic; probability is confined to perception — three transcription
engines in, tiny-voca synthesis out; no generative model touches intent,
mutation, storage or reply text. That is recorded architecture (the zero-
wrong-mutation invariant, OD-K capture-and-confirm), not an accident, and the
new map documents it as such. New research doc:
`research/DETERMINISTIC_PROBABILISTIC_GENERATIVE_MAP.md` — one-pipeline view
(stage × class), deterministic/probabilistic/generative inventories with
file:line, frontier nodes D1 (parser conformance/fuzz harness), D2 (data-
driven normalize repairs), D3 (session-local anaphora), P5 (confidence-
ordered review), G2 (alias induction from the observations inbox — offline
generation, human-confirmed, deterministic in-app), G5 (wake word, deferred),
plus rejected-direction and assumption ledgers; registered work (T4/T9/T10/
T19/T21/T26/T30–T33, hybrid shadow, engine-promotion rule) is connected, not
duplicated. One new register row, 167 (backlog §2.15): the cloud-ASR prompt
in `asr/service.py` hardcodes catalog vocabulary ("chai or chini") and
silently goes stale the day runtime catalog growth (T30/T32) lands — the
same two-vocabulary-surface family as finding 80, unguarded because no test
reads the service layer. Explore-and-document scope only — no code changed.

## 12 December 2026 (evening, fourth pass) — brands implemented on the landed schema (finding 166 / T32)

The owner directed proper implementation after the brand exploration. The
parallel session had landed T32's foundation in the meantime
(`public/catalog.js`: grouped items with aliases/Devanagari/provenance,
tombstones, `addCatalogItem` with validation, a runtime Hindi-forms hook,
the Devanagari guard test closing 143's input-guard half, and 163's
unit-aware recovery text — 204 tests at handoff). On that foundation this
pass implemented the brand layer (finding 166, option (a) brand-as-input-
alias): `brands: ["tata", "lipton"]` on chai, `brandTokens()` beside
`tombstonedNames()`, brands validation in `addCatalogItem`, an
adjacency-gated `stripBrands()` in the engine pipeline (a brand token
immediately before a recognized item is a modifier; brand alone, before an
unrecognized word, or after the item stays and rejects honestly — the
finding-85 property survives), `टाटा → tata` in the Devanagari map, and
`salt → namak` in the normalize chain. Battery at close: "tata tea 100 gram
ke 4 packet likho" and "टाटा चाय 100 ग्राम के 4 पैकेट लिखो" both order
chai-100 ×4; "lipton tea do packet" and "tata chai do packet" flow into the
normal pack-size question; brand-alone, brand-after, possessive,
brand + uncataloged product, and the mixed multi-product sentence all stay
honest no-change (the mixed sentence rejects atomically; the named-blocker
variant is T19/T30 clause-level grammar). S2: the "finding 166" fixtures
failed before the strip layer existed and pass after. Register rows 166 and
158 updated (T32 foundation credited to the parallel session; persistence
of owner-added items = T30). Suites at close: 206 pass / 0 fail node,
3/0 Python. No Git mutation performed.

## 12 December 2026 (night) — T30/T31 landed by the parallel session; decline-seam fixes and the demo beat

The catalog-add flow and observations inbox landed from the parallel session
while a settle monitor watched (214 fail 4 → 218 green in ~40 s): conditional
"Add kar dun?" ask, catalog-add → haan → pack capture → addCatalogItem →
auto-retry → order applied (`catalogAdded`), tombstone-tolerant with
Devanagari capture; observations inbox bounded/dedup/shop-words-only, fed by
declined and failed offers; catalog persistence loads before draft validation;
Delete-all and the privacy policy cover both stores; 159's queue half landed.
Verified end-to-end at Tier 2: "namak do packet" → "Add kar dun?" → "haan" →
"500 gram" → "500 gram namak ke 2 packet" applied with catalogAdded; a fresh
repeat applies directly. Two seam bugs found in the settled code and fixed
with an S2 fixture ("finding 166 seam" in tests/catalog-add.test.js): the
generic pending-cancel shadowed the catalog-add decline so "cancel" never
reached the inbox, and "nahi" re-asked forever instead of declining — both
now decline with `observed` set. The demo script gained the teach-the-catalog
beat (finding-63 class). Brand battery re-checked: intact. Suites at close:
219 pass / 0 fail node, 3/0 Python. No Git mutation performed.

## 12 December 2026 (late night) — catalog-add browser run: T30 browser half, reload persistence, and the 153 pair verified

Built the missing browser harness (`tests/browser-fixtures/cdp-lib.mjs`,
dependency-free CDP over Node's WebSocket, headless Chrome, isolated
profile, 390×844 DPR 2) and the catalog-add scenario
(`catalog-add.scenario.mjs`), then ran it against the working tree on an
isolated 3111 server. 21/21 steps pass: the provider line is visible with
the voice-help disclosure closed and open (the finding-153 capture pair
`provider-line-{closed,open}-390.png`); the chip "Add to catalog" button
clicks through to the same offer; declining with "nahi" records "namak" in
the observations key and renders the "Noted items" block; the chip → haan →
"500 gram" path adds namak and applies "500 gram namak ke 2 packet"; the
review-readback gate then Save stores the draft and
`bol-ke-mangao-catalog-v1` holds the voice-added item with its provenance;
after a real reload, "namak 500 gram ke 3 packet likho" applies directly —
added SKUs survive restarts. Three scenario-side bugs were fixed along the
way (await-in-predicate syntax, a skipped review gate, a guessed storage
key) — the app was not implicated. Run record:
`docs/evidence/catalog-add-run-2026-12-12.md`; README documents the
harness. Closes: 153 (capture pair), the T30 browser half, and reload
persistence. Still owed on the browser debt list: the 97 two-tab rerun and
the T8 import/export click-through. No Git mutation performed.

## 12 December 2026 (night, fifth pass) — det/prob/gen pass reconciled against the landed tree (finding 168, tasks T37–T39, §23)

Ran the standing comprehensive-reconciliation brief over the evening
det/prob/gen exploration (§2.15) against the tree after the
T32/T30/T31/166 landings. Results, all read-only: (1) finding 167 confirmed
and **narrowed — its trigger is live**: runtime catalog growth landed and
persists (`public/catalog.js`, `catalog-storage.js`) while the cloud-ASR
prompt (`asr/service.py:73`) is still frozen at "chai or chini", so the
budgeted fallback degrades exactly on the items the OD-K add flow exists
for; home re-pointed to new task T37. (2) New finding **168** (§2.16):
runtime SKUs have an input-vocabulary guard (Devanagari forms in the
schema, the 129 guard test) but no output-vocabulary guarantee — the
finding-80 rule is unenforceable for runtime items by construction, and an
unmapped added name (e.g. "besan") fails `toHindiSpeech` on every reply
containing it, including the add-flow asks themselves, demoting the whole
message to the browser voice via finding-74's all-or-nothing rule; the
scripted demo beat survives only because "namak" happens to be mapped.
Decision gate proposed as OD-L (recommended: wire the already-captured
Devanagari forms as spoken-output data). (3) Frontier nodes minted as
unclaimed tasks: T37 (prompt, executable now), T38 (parser conformance/fuzz
harness, executable now), T39 (offline alias induction from the T31 inbox,
gated on usage data); D3/P5/G5 deferred with triggers intact; D2 narrowed
(aliases/brands/Devanagari are now data; `salt → namak` joined the
normalize chain as code, so the repair-accumulation pattern continues).
(4) The map doc gained a dated currency section (§8; history preserved —
its inventory line refs went stale when the catalog moved to
`catalog.js`), and the exploration-map frontier row was rewritten (its
"D2 and 167 land with T32" falsifier was falsified by the landings).
(5) Canonical totals recomputed on the verified §21 basis: **findings
1–168 — 117 closed, 51 open** (backlog §23.3 records the derivation and
two chronicle arithmetic defects, not rewritten: §19.2 double-counts
161/163, and the stale 165-ID totals omit 166's closure). Also noted: this
worklog now carries two "fourth pass" headings (the det/prob/gen entry and
the brands entry) — same duplicate-numbering class as the backlog's two
§18s; left readable, not rewritten. No independent council reviewed this
reconciliation (owner-invoked per convention); no runtime probe was run.
Implementation remains unauthorized — T37/T38/T39 are registered and
unclaimed; people gates unchanged. No Git mutation performed.

## 12 December 2026 (night, execution pass) — finding 168 implemented (OD-L option (a)); T37/T38 verified, strengthened, and duplicates retired (§25)

The owner's post-audit execution directive authorized implementation.
Baseline: 220/0 node, Python OK. Failing-first throughout, one coherent
vocabulary-surface batch:

- **168 (OD-L option (a)) implemented:** `spokenCatalogWords()` in
  `catalog.js` derives one pronunciation per item from the schema's
  captured Devanagari forms (item form at index 0, before brand compounds;
  formless items stay absent); `toHindiSpeech(text, extra)` in
  `speech-text.js` fills the voice map with static-curated priority;
  `app.js` passes the runtime forms at all three reply-path call sites
  (reply() utterance, reply() spoken check, handle() speech-text choice).
  A runtime-added SKU now speaks via the local Hindi voice from schema
  data instead of silently demoting every reply — including the add-flow
  asks — to the browser voice. S2: the voice-map unit, catalog unit, and
  wiring pin each failed before and pass after. OD-L resolved by agent
  judgment under directive §19 (owner-overridable; (b)/(c) recorded in
  §2.16). Residuals recorded: formless added items still demote honestly;
  no `hi-Latn` mark for those replies (screen-only, pre-existing class).
- **T37 verified + strengthened, not duplicated:** the parallel session
  landed the catalog-independent `TRANSCRIPTION_PROMPT` mid-flight (§24);
  this pass strengthened the canonical Python pin (extracts the prompt
  literal, rejects every known SKU name/synonym) and retired its own
  duplicate Node pin. Rebuild receipt stays owed.
- **T38 verified + salvaged, not duplicated:** the parallel session's
  `parser-fuzz.test.js` is canonical; this pass extended it with the
  changed⇒row-diff direction, the "Koi badlav nahi hua"⇒no-change
  guarantee, pending-stage row granularity (finding 159's property), and
  an always-on facade detector; its own duplicate harness was retired.
  Zero engine violations under the extended battery (400 cases + pending
  stage); their live-mutation S3 stands.
- Suite at close: **225 pass / 0 fail** node, Python 4/0. Register:
  167 and 168 marked Done with evidence; T37/T38 task rows closed;
  §25 owns the addendum and the canonical totals — findings 1–168,
  **119 closed, 49 open**. Map doc gained §9 (execution status); the
  exploration-map frontier row now records the executed state. No
  independent council ran (owner-invoked per convention); the audible
  Tier-4 check of a runtime SKU speaking locally rides the existing
  browser-debt runs, and the T37 rebuild receipt rides the next service
  rebuild. No Git mutation performed.

## 12 December 2026 (night, T33 pass) — noted rows implemented; OD-K sub-decision B resolved "now" by the owner

On the reconciliation's T33 explanation, the owner said "so implement" — the
sub-decision B timing call, exercised: noted rows land **now**. Failing-first
battery first (`tests/noted-rows.test.js`, 13 tests, red against the
un-extended engine), then the implementation, composed with the parallel
session's in-flight OD-A loose/price-point batch by kind-filtering —
`structuredRows()` excludes only `kind: "noted"`; loose rows stay structured
order lines. Behaviour: declining the catalog-add offer in customer mode
(offer stage or pack stage) keeps the ask as a noted row — what was heard,
dashed-rule + "Noted" tag on screen, no quantity field, removal only, never
counted as an item, never catalog-bound (`validateSaved` noted branch:
≤10 notes, name ≤40 chars, quantity 1–999 or null), never a structured order
until the shopkeeper adds the item through the add flow. Decline still feeds
the inbox; cancel abandons without noting; restock mode keeps today's
inbox-only behaviour. Readback speaks notes as "… note mein hai";
openingReply/item-count/status bar count structured rows only (the status-bar
pin was consolidated with the parallel session mid-flight — final shape
`${statusItems}`); the recovery text marks notes "noted". S2: the battery
failed red first, passes after; full suite green at close alongside the
parallel batch. Residuals recorded (backlog §26): unmapped noted names demote
the reply honestly (finding-74 rule, disclosed status; heals via 168's
`spokenCatalogWords` once the item is later added with Devanagari forms); no
auto-promotion; notes bounded at 10. Register: 157 and T33 marked Done;
OD-K sub-decision B marked resolved by the owner; canonical totals —
findings 1–168, **120 closed, 48 open**; suite point-in-time **244 pass /
0 fail** node, Python 4/0. No independent council ran (owner-invoked per
convention). No Git mutation performed.

## 12 December 2026 (night, T33 completion pass) — promotion affordance, Devanagari capture, Tier-4 CDP run

Completed the T33 remainder under the execution directive. (1) **Promotion
affordance**: noted rows carry an **Add** button; `promoteNotedRow()` starts
the catalog-add flow carrying `notedId`, and on success the note graduates
into the structured row (the registered promote clause); a promotion decline
keeps the note instead of duplicating it. (2) **Devanagari capture at
decline**: the offer captures the pre-normalization Devanagari form onto the
pending → the note → `notedSpokenWords()` composed beside
`spokenCatalogWords()` in the reply map (catalog forms keep priority), so
Devanagari-transcript notes — the common ASR case — speak in the local voice
from day one. Design correction made en route: the capture must happen at
offer time (the decline turn's raw is just "nahi"). (3) Housekeeping:
`Note list full hai` joined the speech-text coverage list; a noted-row beat
landed in `submission/DEMO-SCRIPT.md`. (4) **Tier-4 CDP run**
(`research/bench-2026-12-12/noted-rows-cdp.mjs`, real headless Chrome,
typed transcript path): ALL PASS 19/19 — noted row renders distinct and
uncounted, status-bar agreement, Roman-unmapped noted reply demotes
(unmapped counter increments), Devanagari note maps (counter flat), the Add
affordance promotes through offer→haan→pack→add with the note graduating,
save→reload persists notes and the promoted row. The audible check itself
stays owed (counter proxy only). S2: battery grown to 18 tests, all
failed-first; suite at close **269 pass / 0 fail** node, Python 4/0 (the
parallel session's OD-A batch and reviewer fixes grew it in the same
window). Register §26 extended with the completion batch. No independent
council ran (owner-invoked per convention). No Git mutation performed.

## 12 December 2026 (night, §26a hygiene pass) — §2-lag reconciled in code, 135 closed for real

The owner's execution directive covered the whole agent-executable remainder.
Ground-truth pass first: every §2-lag closure claimed by the import-export and
browser addenda was verified in code — 132 (provider refresh at every record
attempt, finding-132 comment), 133 (export fresh-reads stored bytes, refuses
on read failure), 134 (undo recomputes saved via recordMatches), 136 (client
abort 80 s > worst server window 75 s), 160 (Wispr Flow in policy ×2 + demo
boundary line), 163 (unit-aware recovery formatter), 164/165 (conventions
repo-map cohesion + contract-edge notes). All present: §2 State cells updated
in the same pass (the register owns states again). **135 closed for real**:
the two-key import write-and-rollback moved out of app.js into
`applySavedDraftImport()` in customer-orders.js (keys-param; snapshot
refusal before any write; previous bytes restored on failure;
`rolledBack=false` only when the restore itself throws) with a behavioral
mock-storage battery — success, restock-write failure rollback,
rollback-failure reporting, snapshot-mismatch refusal — all failed-first; the
app delegates and the static pin was updated to the delegation architecture
(its honest-failure message preserved). 129 marked closed as
satisfied-by-design (guard test from T32 + entry-time Devanagari capture +
guard-enforced data entries). Genuinely-not-doable dispositions recorded:
people gates (T4/T5/T6/T13), authorization gates (T3/OD-B/OD-C, submission,
demo video), evidence-gated items (T9/T10/T19-remainder, T39, D3/P5/G5
deferred seeds), and the T37 rebuild receipt. Suite at close **273 pass /
0 fail** node, Python 4/0 — point-in-time. No independent council ran
(owner-invoked per convention). No Git mutation performed.

## 12 December 2026 (night, second pass) — the 97 runtime rerun: 23/23 in a real two-tab browser

Built the multi-tab browser harness (`cdp-lib.mjs`: launchBrowser +
newPage, tabs sharing one profile's localStorage) and
`two-tabs.scenario.mjs`, then ran finding 97's full acceptance script at
Tier 4 — 23/23 steps: both wrong-word directions fixed by the rebuild
(directions 1 and 2), the notify branch preserving B's unsaved 7 while A
saved 8, B's stale save refused by the snapshot guard with the draft
intact, the post-reload idempotent save succeeding, and both null-key
delete-all cases (B clean → adopts the empty state; B unsaved → notified
and preserved). **Finding 97 closes; T7's acceptance is met.** Captures:
`two-tabs-{rebuild,notify,nullkey}-390.png`. Run record:
`docs/evidence/two-tabs-runtime-rerun-2026-12-12.md`.

Getting there surfaced and filed finding 167 (§2.15): headless Chrome has
no speech voices, and a browser-voice fallback can hold the turn's busy
flag until the finding-44 watchdog — silently gating every handler in that
window. Browser fixtures now disable spoken replies at load; recorded as a
fixture-environment note, not a product defect. The scenario itself needed
verified edits (dispatch → badge check → retry) because synthetic
dispatches occasionally hit nodes the next render replaces.

Suite state at close: the second parallel batch (catalog growth — chini
250 g) was landing mid-run; 3 tests red at run time including this
session's finding-156 fixture (its pinned reply text changed with the new
pack sizes) — reconciliation is the next session's first task. No Git
mutation performed.

## 12 December 2026 (evening) — Council 5 (CX/UX): six seats on the grown page, documented

The owner asked to "run the council on cx and ux and document". Council 5
ran per the `council-orchestrator` convention (same canonical persona
source and fingerprint as Councils 1–4; freshness gate passed). Six
independent seat analyses (mode/state, speech, CX/commerce, load,
accessibility, skeptic), each probe-backed, over a shared Tier-4 evidence
pass: 12 live-page captures (`docs/evidence/design-council-2026-12-12-cxux-*.png`),
geometry dumps for four states, direct engine probes. Findings 170–199
filed in `docs/AUDIT_BACKLOG.md` §2.18; register integrity fixed first
(browser-run fixture note renumbered 167→169, duplicate `### 2.15` heading
renamed `### 2.17`, §26.3 ledger annotated). One orchestrator lead finding
(reply churn) was killed in cross-examination — it was a capture-script
artifact (`cdp-lib.mjs` `waitFor` silently times out; filed as 199). Two
seats independently corrected the orchestrator's sequential-probe artifact
on the choose-pack answer set. Condensed record: `docs/DESIGN_COUNCIL.md`
Council 5; full seat reports: `docs/reviews/council-5-cxux-2026-12-12.md`.
Review and record only — no code, test, or asset changed. Suite: 274/0 node
at capture time, 302/0 at close (the parallel session added tests
mid-pass); 4/0 Python. No Git mutation.

## 12 December 2026 (late, second pass) — Council-5 P0/P1 fixes + a new P1 defect caught by the two-tabs scenario

Batch executed under the standing execution mandate:

- **171 done** — `jawab/baad/hoga/paya/add` joined the speech map; extending
  the coverage test to walk the live reply families caught a **fifth
  unmapped token the seat had missed**: `likho` — mapped on the engine's
  input side (लिखो→likho) but absent from the speech map, so every T26
  queue-acknowledgement reply demoted to the browser voice. Fixed in the
  same pass; coverage test extended to walk reply families, not only
  catalog names.
- **190 done** — both pack-button sites (choose-pack and the T26 multi
  queue) carry `aria-label="Choose <packSize> pack for <name>"`; static
  pin added to static-marks.
- **199 done** — `cdp-lib.mjs` `waitFor` now throws on timeout with the
  last polled value in the message; the silent-falsy return that
  manufactured Council 5's phantom "reply churn" finding is gone. Both
  scenarios re-ran under the hardened harness.
- **200 filed (P1, open)** — the two-tabs scenario caught a real defect:
  in customer mode after a cross-tab rebuild, a screen quantity edit
  registers (badge NOT SAVED) but the subsequent Save re-writes the
  PRE-edit quantity while the badge shows SAVED — silent loss of the
  user's edit. Reproduced 2×/2 runs with an A-side `setItem` write log
  (`[qty4, qty6, qty6]`) and B-side delivery logs. Mechanism untraced
  (hypothesis: stale draft reference after the rebuild's state rebinding);
  next session's first code task, with the instrumented scenario as the
  failing-first fixture. Steps 18-23 of the two-tabs acceptance are
  blocked on it; steps 1-17 (both rebuild directions, notify, preserve,
  stale-save refusal, reload) pass and are recorded.

Scenario hardening this pass: `setValue` dispatches input+change (the
row-quantity field listens on change only — the silent-first-dispatch
class), `editQuantity` verifies registration by badge and fails loudly,
notify assertions poll from Node (page.waitFor serializes Node helpers
into the page where they don't exist), and spoken replies go off at load
(finding 167's headless hang). Full suite at close: **302 pass / 0 fail**
node, 4/0 Python. No Git mutation performed.

## 12 December 2026 (night, third pass) — Council-5 P0/P1 fixes executed; two catalog-batch tests left red for their session

- **171 done**: `jawab/baad/hoga/paya/add/likho` joined the speech map — the
  extended reply-family coverage caught `likho` (engine-input-mapped,
  speech-output-missing) so the T26 queue acks speak in the local voice.
- **190 done**: both pack-button sites carry item-named aria-labels; static
  pin added.
- **199 done**: `cdp-lib.mjs` `waitFor` throws on timeout (silent phantom
  narration impossible); both scenarios re-ran under it.
- **Two tests left red deliberately**: `catalog.test.js` "grouped schema
  flattens byte-identically" and `engine-fillers.test.js` "reply examples
  come from the catalog" — both pin the parallel batch's OWN catalog
  against its OWN newest brand/item additions (their batch is still
  landing; diffs captured). Not this session's changes; touching them
  mid-flight risks clobbering. Suite at handoff: **mid-landing of the
  parallel session's large batch — count volatile** (observed 301/0 green,
  then 266/3, 306/1, and 308/22-failing within minutes as catalog/grammar
  batches landed; the 22 red are that batch's in-flight tests, including
  two pinning its own catalog against its own newest additions). This
  session's own fixtures and scenario edits were green at every handoff
  where the tree was settled.
- **200 filed (P1, open)**: the two-tabs scenario caught a real defect —
  customer-mode screen quantity edit + Save, after a cross-tab rebuild,
  persists the PRE-edit quantity while the badge shows SAVED (silent loss
  of the user's edit). Reproduced 2×/2 runs with an A-side `setItem` write
  log (`[qty4, qty6, qty6]`) and B-side delivery logs; steps 18-23 of the
  acceptance are blocked on it. Next session's first code task, with the
  instrumented scenario as the failing-first fixture.

## 12 December 2026 (night, final pass) — two-tabs 24/24 against the grown catalog; finding 200 retracted

The step-12 signature ("badge SAVED, storage unchanged") reduced to a
scenario bug: `setQuantity` dispatched only `input` while the row field
listens on `change` — the edit never entered state, the Save click
truthfully re-wrote the identical draft, and no cross-tab event fired.
`setQuantity` now dispatches both events; the full two-tabs acceptance
passes **24/24 against the grown catalog** (both rebuild directions, notify
+ preserve, stale-save refusal, reload + idempotent save, null-key
adoption + null-key notify). **Finding 200 retracted as an app defect** —
register row corrected with the write-log evidence; the badge's truthful
SAVED under the fixture's own error is the finding-95 content rule holding.
Run-record addendum appended. Catalog-add scenario reconciled against the
grown catalog (the parallel session's jeera re-pin). No Git mutation.

## 12 December 2026 (evening, execution pass) — Council 5 P0/P1/P2 executed under the owner's directive

The owner issued the post-audit execution directive; Council 5's findings
moved from record to implementation, coordinated live with the parallel
session (which landed 171, 190, 199 and part of 170 — verified before
building anything). This session: 198 (scenario re-pinned to jeera, re-run
21/21, dated addendum); 172 (five help-line tokens, S2); 176 (bare-"not"
guard, S2); 191 (role="alert" symmetry, S2); 184 (hand-off gate + the
`.draft-handoff[hidden]` display guard — the flex display defeats the
hidden attribute, caught live — plus Tier-4 pair); 189 (focus restore in
both render paths + tabindex="-1" fallbacks; Tier-4 re-probe: zero
body-drops on Remove/chip/customer-chip); 183 (privacy split per the
Council-1 contract, pin + Tier-4 capture); 193 (contrast contract extended:
request-summary surface, nine pinned text pairs, boundaries recolored to
≥3:1, S2). One real defect of my own caught mid-flight: the first 184 gate
used the `$` helper with a class selector and broke render() — fixed with
the sibling within minutes, then guarded by pins. Register rows 172, 176,
183, 184, 189, 191, 193, 198 closed with receipts. Suite 336/0 node, 4/0
Python at close. No Git mutation.
