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
