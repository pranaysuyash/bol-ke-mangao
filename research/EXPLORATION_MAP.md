# Bol Ke Mangao exploration map

Last reviewed: 30 November 2026. This indexes decisions and evidence rather than duplicating their source.

| Area | Current evidence | Next falsifier or decision |
| --- | --- | --- |
| Hindi speech input | User transcript and synthetic paths show partial capture; full real human order flow unverified. See `../docs/AUDIT_AND_IMPLEMENTATION_PLAN.md`. | Real speaker add/clarify/save on supported device, noisy input, no-key fallback. |
| TTS quality | `TTS_REFERENCES_AND_EVALUATION.md` records tiny-voca, Kokoro and Piper samples, proxy checks, remaining models, F5 attempt and licensing boundaries. | Independent listening and number accuracy; no best model established. |
| Parsing and safety | Canonical engine is `../public/engine.js`; atomic change, pending clarification and no-send tests exist. | Broaden adversarial multilingual fixtures; generic intent understanding and complete mutation testing remain open. |
| Draft persistence | Browser-local separate restocking/customer storage; corrupt data and observed stale-tab saves are protected; simultaneous writes are not atomic. | Evaluate an IndexedDB transaction or single-writer design, recovery UX, and unsaved draft policy. |
| Submission | `../submission/SUBMISSION-STATUS.md` and live portal, which has contradictory countdown/sidebar status. | Public repo, demo, reviewed pitch, complete form, receipt; explicitly gated effects. |
| Shopkeeper perspective | `../docs/SHOPKEEPER_PERSPECTIVE.md` records the submitted target user and clearly labeled hypotheses. | Consenting shopkeeper interview and noisy-counter task observation. |

Voice input and playback failure fixtures are recorded in `../docs/AUDIT_AND_IMPLEMENTATION_PLAN.md`. They use simulated media events and do not establish human speech recognition or listening quality. The browser unload warning needs an interactive confirmation test. Local endpoint origin checks are not authentication and do not make the app safe for public hosting.

Continuation: `../docs/AUDIT_AND_IMPLEMENTATION_PLAN.md` findings 24–26 track readiness, upload deadlines and cooperative Web Locks. Q8 matched samples and signal measurements are in `TTS_REFERENCES_AND_EVALUATION.md`; human quality and browser contention remain open.

Human speech: `human-speech-evaluation/results.json` records three public dataset rows run locally. The no-key recognizer performed poorly on these examples. It is a small, non-kirana, prerecorded test and does not establish accuracy for live microphones or OpenAI. Source card: https://huggingface.co/datasets/WhissleAI/Meta_STT_HI_Set1

Listening panel: `tts-auditions/listening-panel.html`; identity key is separate. Its existence is not a listener rating or product voice selection. See findings 29–30 in the audit for local-transcript review and disconnected-request handling.

Recovery: the draft provides copyable text for conflict recovery; see finding 31 in the audit. Voice testing is paused at the operator’s request.

Customer lifecycle: explicit save now retains a name or note without requiring a catalog item. Fully blank drafts and pending clarifications remain blocked; see audit finding 32.

Voice tests resumed: see the 30 November resumed-testing entry in the audit. Built-in-microphone speaker replay failed to match the sample; direct OpenAI controls recognized speech but changed important details. Live human order speech and a human voice-preference comparison remain open.

OpenAI model exploration: `human-speech-evaluation/openai-model-comparison.json` records four direct calls on two public, non-order examples. Resampling differs from the app pipeline; the result does not justify a model change. A controlled, consented kirana-domain corpus and exact quantity scoring are needed.

Voice diagnosis continuation: `../docs/AUDIT_AND_IMPLEMENTATION_PLAN.md` finding 33 records the fallback provenance fix, browser simulation, physical replay limitations, and the controlled prompt comparison in `human-speech-evaluation/prompt-comparison.json`. Do not treat injected recorded speech as live microphone evidence. The earlier pause entry above is historical; voice testing has resumed. Representative live-human order and customer speech remains open.

Dataset research, 30 November: `HINDI_SPEECH_DATASET_SHORTLIST.md` compares LAHAJA, existing Whissle Hindi data, Hinglish mixtures, Common Voice controls, Navana, and Kaggle leads, including access and license uncertainties. No newly found dataset has yet been run as a representative kirana benchmark; LAHAJA has conflicting license labels and a gated access notice.

Host and network exposure (9 December): the public clone HEAD and the local copy are the same code. `server.js` binds `0.0.0.0`, so the documented `npm start` path serves the app and the unauthenticated speech route to the local network; Compose binds `127.0.0.1`. A LAN page also loses `crypto.randomUUID()`. See findings 34–35 in the audit and `../lab/AUDIT-LEDGER.md`. Next falsifier: a phone opening the Node start path, then a check with the bind fix applied.

Future customer orders: see “If we build the full customer order workflow” in [the audit plan](../docs/AUDIT_AND_IMPLEMENTATION_PLAN.md) for tonight’s Anita case, stable customer IDs, combined utterances and loose-goods validation.
