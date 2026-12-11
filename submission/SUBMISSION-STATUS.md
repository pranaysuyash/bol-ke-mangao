# Round 2 submission status: 30 November 2026

> Artifact map, 10 December 2026: `submission/pitch-refresh/` holds the canonical deck (audit decision 50). Its PPTX is the current nine-slide build; its PDF is still the 30 November eight-slide file until a machine with LibreOffice runs `npm run pdf` (backlog item 60). `submission/Bol-Ke-Mangao-Pitch.pdf` and `.pptx` are the 30 November green deck from the superseded builder: keep them as a record, do not submit them. The demo plan is `DEMO-SCRIPT.md`; the video is not recorded.

> Currency note, 9 December 2026: every test count, archive hash and archive name below describes the 30 November 2026 state and stays historical. The repository has changed since. As of 9 December 2026, `npm test` runs 70 tests, all passing. The submission has still not been sent, and no receipt exists.

The authenticated dashboard's main panel and submission form showed a 30 November 11:59 p.m. deadline and a live countdown, while the sidebar simultaneously said the round was closed and no build was submitted. The submission form opened, but no submission or acceptance receipt was observed. The page did not explicitly label the deadline's time zone.

## Audit update

The 30 November audit fixed stale mixed-command saves, observed restocking data conflicts, recorder callback ownership, truncated-recording review, failed-playback recovery, delayed speech startup and several parsing ambiguities. See `../docs/AUDIT_AND_IMPLEMENTATION_PLAN.md` for evidence and unfinished checks. The updated app service is running, but full real-human speech and a naturalness preference test remain unverified. A browser unload warning has unit coverage, not confirmed interactive browser evidence.

## Prepared

- Refreshed source review archive: `Bol-Ke-Mangao-source.zip` (previous archive preserved as `Bol-Ke-Mangao-source-pre-audit-2026-11-30.zip`). It contains the app, Docker setup, tests, README, `.env.example`, TTS research and the provided screenshot. It excludes environment files, credentials, local model caches, generated agent context and runtime data.
- Pitch: `Bol-Ke-Mangao-Pitch.pdf` (8 pages, below the form's 10 MB limit). Its problem, user, dependency and launch sections were checked using extracted text. The deck remains conservative about real-world voice validation.
- Demonstration outline: `DEMO-SCRIPT.md`. A real video and YouTube URL are still needed.
- Independent, isolated Compose test with `OPENAI_API_KEY` empty: main screen loaded and speech configuration reported the local provider. A second check extracted the reviewed source archive into a fresh temporary directory, built both Compose images, and confirmed the main screen and local provider. Existing working containers were not modified by these checks. Docker used its local build cache; this does not prove a fresh remote download or recognition accuracy.
- After the audit, 39 JavaScript tests, 3 Python tests and 7 isolated service checks passed locally; provider timeout and concurrency remain untested. The user's real speech produced a legible transcript of chai and salt, but it was rejected because salt is unsupported and the chai pack size was missing; the resulting feedback was corrected later and verified with the transcript field. The full real-speech add/clarify/save flow remains unverified.

## Required before submission

1. Authorize the Git operations and publication of the reviewed source to a public GitHub repository; then verify it is public and starts from a clean checkout without a key.
2. Record the working app for no more than three minutes and publish it to YouTube as public or unlisted. Clearly identify any typed or Wispr Flow transcript fallback, and do not claim an unobserved microphone result.
3. Complete the form with the repository URL, YouTube URL and pitch PDF; select the state where the entrant is based. Review the checkboxes and submit once, then verify a receipt. Live link is optional.

No public repository, video upload, Git mutation or final submission was performed in this preparation.

The refreshed archive was extracted to a new temporary directory: all 39 Node tests passed and `docker compose config --quiet` succeeded. ZIP integrity and common credential patterns were checked. This is not a fresh uncached image build or a public-clone verification.

Continuation: the local app and speech service were rebuilt with cached layers and the existing OpenAI configuration preserved. A small public human-Hindi audio check found poor local no-key recognition; this is negative evidence and must not be portrayed as a successful live demo. Cross-tab locking coordinates current supported browsers, with legacy-tab limitations. See the audit record for the proxy and service deadline tests.

The operator has paused voice tests. Continue only non-voice implementation and review until the pause is lifted. A manual recovery-text view was added for unsaved drafts and checked with fictional customer details.

The source archive was refreshed again after the continuation; the preceding archive is preserved as `Bol-Ke-Mangao-source-before-continuation-2026-11-30.zip`. That earlier continuation archive contained 45 allowlisted files and, in a fresh extraction, passed 31 non-voice checks plus `docker compose config --quiet`. Its SHA-256 was `0cefdaf82ce9a801503b3fc9969e3ea9f4ba4341a0311c50209d0ec6bbb0c344`; it is preserved as `Bol-Ke-Mangao-source-before-customer-save-2026-11-30.zip`. The screen does not prove absence of every secret; clean uncached builds and publication remain separate.

Customer draft save now supports name or note without a catalog item; an isolated muted browser fixture verified save and reload. Nothing is sent.

After the customer-details-only save change, the source archive was refreshed again. That earlier snapshot has SHA-256 `209b42160770bace7e3e37978cda5fcac8a5b8a142525402fe18aaa1d01aad7d`; ZIP integrity and common credential-pattern checks passed. 32 non-voice checks passed in the project checkout. Voice tests remain paused.
The current archive was also extracted to a fresh temporary directory, where the same 32 non-voice checks and Compose configuration validation passed.

The preceding source archive SHA-256 was `48ea3369d8a6e1ed46e41b5e707d2693a3d7459f43012da71d79662b26b30911`; it is preserved before the concurrency evidence update. ZIP integrity and common credential-pattern checks passed. A new extraction passed 32 non-voice tests and Compose configuration validation. Voice testing remains paused.

The preceding archive SHA-256 was `beb1cf8f583bc054b62bec5d1cb7b963a6b6625490d5b12b267947494c6547a0`; it is preserved before voice testing resumed. ZIP integrity and common credential-pattern screening passed; this revision adds the concurrent-tab observation to the audit. Two isolated current-version tabs saved conflicting fictional customer notes concurrently: one save succeeded and persisted, and the other was rejected without losing its in-memory edit. Voice testing remains paused.

Voice testing resumed at the operator’s request. Two physical microphone captures of speaker-played human speech did not match the known sample, while direct OpenAI controls changed important content. This does not prove live order recognition, and the demo should not claim that it does. The voice-testing pause statements above are historical.

The source archive was refreshed with the resumed voice-test evidence. The prior archive SHA-256 was `3a0496b955e32af335ab3142dfe4cbac5a54578485e70c6ea76050fb324816a2` and it was preserved before model comparison. Integrity and common credential-pattern screening passed; human-speech WAVs are excluded. The implementation did not change during this voice test.

Latest source archive SHA-256 `e551adc23d32f6ac1e23d7ed2b90797d5e37b80bb205c395177bacec49efb1ea` includes the subsequent limited OpenAI model-comparison evidence. ZIP integrity and common credential-pattern checks passed; research WAVs remain excluded.

### 30 November: voice evidence update

The local app has been rebuilt with explicit disclosure when OpenAI returns no words and local recovery needs review. Automated tests and a simulated browser fallback flow passed; actual microphone replay of recorded human speech did not match, and no successful live-human end-to-end test is established. A source package predating this change is stale until refreshed. Do not claim live voice accuracy or a completed submission on this evidence; see `../docs/AUDIT_AND_IMPLEMENTATION_PLAN.md` finding 33.

The allowlisted source archive was refreshed after finding 33, with its previous version preserved as `Bol-Ke-Mangao-source-before-fallback-provenance-2026-11-30.zip`. ZIP integrity and forbidden credential-file names were checked; SHA-256 `8f0cb06097006ca97e421b9382d6075362e08afb72e5507d23ed9e211dddd4c5`. This check does not prove that all secrets are absent or establish an external build or submission.

## Submission verification — item counts and pack sizes

- Current checkout, Tier 2/S1. `npm test` passed 49 checks. `python3 -m unittest discover -s tests -p 'test_*.py'` passed three. These cover parser ambiguity and atomicity, saved-draft safety, concurrent writes, speech-response handling and fallback state.
- Local Chrome, Tier 4. On an isolated origin at 390 px wide, typed Hinglish produced 2 draft items with 4 × 100 g and 2 × 500 g. An unsized chai request appeared in the clarification panel without changing draft rows. Selecting 100 g changed the row. Restock and fictional customer drafts saved and survived reload. The page fit the viewport without horizontal overflow. Spoken replies were disabled for this run.
- Live provider, Tier 5 for the API call. The project's OpenAI transcription function used the shared Projects environment file and returned “Please add four packets of tea.” from synthetic audio. This bypassed the app's microphone and proxy.
- Local deployment works as of 10 December 2026. Docker Desktop started, `docker compose up --build -d` built and ran both services, `/api/speech-config` returned `{"provider":"local"}`, and `node --test tests/integration/*.test.js` passed 7 of 7 against port 3000. The spoken reply path was exercised in the browser: `/api/speak` 200, a 2.63 s WAV, playback to `ended`, and `#status` back to `Ready when you are`. Before making a live voice claim, verify a consenting speaker through record, transcribe, clarify and save, because a typed transcript and a synthetic reply are not that proof. The typed transcript path is suitable for a disclosed fallback demonstration.
- The previous source ZIP predates the item UI. The refreshed local submission candidate is `Bol-Ke-Mangao-source-submission-candidate.zip`; preserve the previous package for comparison. Public repository, video link, portal acceptance and receipt remain open.
- Candidate verification. ZIP integrity, credential filename and common secret-pattern checks passed. A clean extraction passed all 49 JavaScript tests and `docker compose config --quiet`. The archive contains 49 files. SHA-256 `8a2988904b93de6ef3620065ccd766508960d0a49fadb3ee89d5bdd5bd801432`. Compose configuration validation does not require a running daemon.
- Candidate refreshed after a concurrent parser update. Clean extraction passed Node and Python tests and Compose configuration validation. Current SHA-256 `5f6f3c285131ad852159db9c02e4fd42d98eecc688dd935eab04aac54726be08`.

## Follow-up after Docker recovered

- The existing local Compose services were up. `GET /api/speech-config` reported `openai` and all seven checks in `node --test tests/integration/asr.test.js` passed. An HTTP upload via the running app returned “चाय के सौ ग्राम वाले चार पैकेट लिखो।” with provider `openai`. The running container predates the item-count markup.
- Chrome's virtual microphone reached the OpenAI route through the browser recorder, but this run did not establish that the response produced the expected draft row. Keep the voice claim limited to transcription and use the explicitly labeled typed demo for the verified order flow.
- The existing GitHub repository `pranaysuyash/bol-ke-mangao` is public. Its default branch was at `96ce35d812df553368795f1f5771a8c0669ffa66` when checked, and its public HTML lacked the item count. Publishing the verified candidate expands what that repository shares and requires explicit source-publication and Git approval.
- Local demo `Bol-Ke-Mangao-typed-demo.mp4` runs 22.25 seconds and decoded without errors. It records the running current UI with a typed-input label, mixed pack sizes, a clarification, and the saved-on-device status. It has no audio track. YouTube upload and portal receipt are pending.

## Deadline triage — 30 November, approximately 19:00 IST

The signed-in form displayed a deadline of 11:59 p.m. tonight, approximately 4 hours 58 minutes remaining, and zero of three required items. It requested GitHub, a YouTube demo up to three minutes, and a PDF up to 10 MB. The live link was optional. The public event pages showed conflicting dates, so use the authenticated form's countdown for scheduling.

The demo and release council prioritized a clean no-key launch of the exact candidate, an approved GitHub update and unlisted YouTube upload, then portal validation and a receipt. The 22.25-second typed demo decodes cleanly and is the fallback if a live demo rehearsal fails. The refreshed PDF has eight pages and is under 1 MB. The archive integrity check passed and its four frontend files, server and Compose file matched the checkout. The existing local-provider instance served the old UI, and public GitHub HEAD remained 96ce35d. Neither establishes a clean launch of the current candidate. The separate four-turn OpenAI synthetic browser replay passed through save and reload. Final publication and portal submission require owner authorization.
- Portrait narrated demo: `Bol-Ke-Mangao-mobile-narrated-demo.mp4`. Captured from the running app at a 432 × 768 touch viewport. Verified mixed packs, an unchanged draft while clarification was pending, the resolved quantity, and the saved status. Narration uses local eSpeak NG male speech. Fish Audio Free was not used because publication rights for the intended use and voice were not verified.
- Latest narrated mobile demo: `Bol-Ke-Mangao-mobile-fish-local-demo.mp4` (43.23 s, 864 × 1536 H.264 with AAC). Six Arjun takes generated through the established Fish Audio `s2.1-pro-free` route were normalized and mixed with the captured picture. Full decode and sampled visual inspection passed. Narration is a separate production track. The app's runtime speech models were local and its spoken replies were muted in the recording.
- Isolated keyless speech service with the existing ASR image and current checkout: provider reported local. The 432 × 768 Chrome touch viewport drove the real MediaRecorder with synthetic Hindi input. Local Whisper returned an imperfect transcript, no draft rows appeared before review, and the recorded user flow corrected the text and added a second pack. Two pack sizes and quantities appeared. An unsized quantity change waited for a choice, then the draft saved and survived a reload. No actual supplier order was sent. This is synthetic browser evidence, with no live handset or human-speaker accuracy claim.
- Current isolated run: 49 JavaScript tests, 3 Python tests and 7 HTTP speech integration tests passed, including local Hindi WAV output. The local OpenAI-enabled Compose stack was preserved. No video upload or submission was performed.

## Publication and portal staging

Public main advanced to `9f31e0bced3b967674c8374963b6652b0c6214d5` with seven code and test files. A clean checkout passed 49 Node tests and a no-key Compose build and launch. The served HTML matched the checkout and speech config reported local. YouTube Studio confirmed the narrated typed demo as unlisted at https://youtu.be/1XYMEBUxhIY. The Scaler form showed three of three artifacts staged, including the refreshed PDF. State, occupation and institution or company require entrant input. No final submission receipt yet.

## Consolidated pre-submit checklist — 30 November, after the Shruti and pitch updates

- [ ] Confirm the signed-in form is accepting submissions and check its countdown. Earlier evidence showed 30 November at 11:59 p.m. without an explicit timezone, and conflicted with the public page and sidebar. The last recorded form state was staged, three of three artifacts, without a receipt.
- [ ] Choose the exact judged build. Public main was independently rechecked at 9f31e0bced3b967674c8374963b6652b0c6214d5. That snapshot previously passed a clean-checkout keyless Compose launch on a cached host. Local Shruti and budgeted cloud fallback are newer. If publishing them, review the exact diff and public scope, obtain Git and publication approval for that revision, and retest the exact public commit keyless. Check Linux AMD64 for Shruti if it is the candidate. Port 3307 reports local; port 3000 reports OpenAI. Neither port represents a public checkout automatically.
- [ ] Rehearse voice input, transcript review, pack clarification, save and reload with a physical microphone on the chosen keyless build. Use supported chai packs and score the exact quantities. The earlier Whisper replay misheard the spoken save command. Recheck that utterance on Shruti. If using the Save button or transcript correction in the demo, show it explicitly.
- [ ] Verify the staged YouTube video and its claims against the selected build. The existing unlisted demo is https://youtu.be/1XYMEBUxhIY. It is a narrated typed-input demonstration. If replaced, verify the new public/unlisted link and three-minute limit. Confirm narration rights for the actual uploaded track.
- [ ] Verify which PDF is attached. The newest local candidate is pitch-refresh/Bol-Ke-Mangao-Pitch-Professional.pdf (eight slides, under 1 MB). The revised slide 3 uses a labelled reconstruction. A genuine app capture is a polish item. Reconcile provider, demo, evidence and proposed pilot/pricing claims with the selected build.
- [ ] Complete entrant state, occupation, and institution/company, review declarations, confirm all three artifacts are accepted, then submit once with explicit approval. Verify and preserve the confirmation and any later link-validation status.

Defer stable customer identities, duplicate-name resolution, combined spoken customer/item commands, loose goods and catalog expansion, cross-device persistence, broader real-shop testing, and a production voice quality study. Keep tiny-voca for this release unless a replacement is separately cleared and verified. Piper preference is one listening result and its voice rights remain unresolved. The optional hosted URL and additional slide polish are not required artifacts.
- Hindi mobile cut supersedes the English-narrated cut for review. A fresh isolated build used the current Shruti ASR service with no OpenAI key, and the real Chrome recorder captured synthetic Hindi input in a mobile touch viewport. Shruti produced a reviewable imperfect transcript. The capture shows correction, two item rows, pack clarification, save and reload. The separate narration is Ananya on Fish `s2.1-pro-free`, using Devanagari for the entire script. A local transcription check on the opening cue recognized “बोल के मंगाओ” verbatim. 50 JavaScript, 3 Python and 7 speech HTTP tests passed. The 46.57-second portrait MP4 decoded fully and sampled frames were inspected. SHA-256: 19aee1013f2eac6cc3afbd7a192e75095aab171339e47c141fcf353ef8bb2b43.
