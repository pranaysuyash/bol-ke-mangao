# Manual browser fixtures

These are test-only browser scripts, never loaded by the shipped page. Run each on an isolated local origin with a temporary copy of `public/`, inject its script before `app.js`, and serve it with the local Node server. Use a closed local port as `ASR_URL` for `voice-failure.js`. Do not use a real user's browser storage or physical microphone.

- `speech-startup.js`: status request fails once, then succeeds. The microphone should start disabled and become available after the bounded retry.
- `recording-limit.js`: the 29-second limit is accelerated and the microphone/provider are fakes. The transcript should be visible for review, the draft unchanged, and the draft should update only after Use transcript.
- `recorder-race.js`: start a recording, allow the first fake recorder to fail, and immediately start a second recording. After five seconds, the old stop event must not stop the second recording. Stop or close the isolated test afterward.
- `voice-failure.js`: force the local speech service and browser synthesis to fail. Add an item through the transcript field. The screen must request review, and an explicit review action must enable a subsequent save.
- `catalog-add.scenario.mjs`: drives the T30/OD-K flow with the CDP harness (`cdp-lib.mjs`, headless Chrome, reusable): the chip Add click-through, the decline into the observations inbox, the review-before-save gate, and reload persistence of the added SKU. Also captures the finding-153 provider-line pair. Run: `node tests/browser-fixtures/catalog-add.scenario.mjs <base-url> <evidence-dir>` with the app served on that URL; record: `docs/evidence/catalog-add-run-2026-12-12.md`.
- `delete-undo.js`: seeds two saved customer orders and one saved restock draft, and shortens the ten-second undo window to 1.2 s. Delete an order, undo it, and watch a second delete lose its undo after the window. Then arm, cancel and confirm "Delete all saved data". The list, the undo row, the reply and the stored keys must agree at each step.

Manual fixtures demonstrate UI state under injected conditions, not real microphone accuracy, production readiness or screen-reader conformance. The audit record contains the observed results.
