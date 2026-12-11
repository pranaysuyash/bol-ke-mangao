# Bol Ke Mangao — demonstration plan

Target: 2 minutes or less, recorded in one continuous take after a real voice check is completed. The judge must see the actual app running. Do not label transcript fallback as live microphone recognition.

## Before recording

- Open http://localhost:3000 with Docker running. Use a browser that supports microphone recording and a working microphone. With OpenAI configured, recordings are sent to OpenAI; otherwise the app uses local transcription.
- Test the exact phrases below before recording. Review the transcript and spoken reply. If recognition is unreliable, record the fallback as such and do not claim native microphone accuracy.
- Use a fresh browser profile/origin or a clean draft only if already empty; do not delete personal browser data. Avoid showing other browser tabs or private information.

## Script and on-screen actions

**0:00–0:15 — Problem.** “A kirana shopkeeper notices low stock while serving customers, but may only prepare the reorder later. Bol Ke Mangao helps capture a reviewable draft by voice.” Show the empty draft and fictional supplier Sharma ji.

**0:15–0:40 — Add.** Tap Start recording, wait for Listening, then say: “Chai ke sau gram wale chaar packet aur paanch sau gram wale do packet likho.” Tap Stop recording. Show the transcript, readback and the two draft rows, 100 g × 4 and 500 g × 2. If the microphone fails, show the same phrase through “Use transcript” and explicitly say it is fallback.

**0:40–1:00 — Clarify.** Say: “Chai teen kar do.” Show the prompt asking which pack, and that both quantities remain unchanged. Say: “Sau gram wale.” Show 100 g × 3 and 500 g × 2 and the reply.

**1:00–1:15 — Save.** Say: “Draft save karo.” Show the saved status and the message that nothing was sent to Sharma ji. Refresh once and show the quantities restored in the same browser.

**1:15–1:40 — Customer order, delete and undo.** Select “Customer order”, click “+ New order”, type Anita in Customer name, and add one item through the transcript field (say that this typed step is not microphone recognition). Save with “draft save karo”. Then click “Delete this order” and show the reply and the Undo row. Click “Undo” and show the order back in the list. Optionally show “Delete all saved data” armed and cancelled. The Undo offer ends after ten seconds. Do not show a real customer name.

**1:40–2:00 — Boundaries.** “This is a small prototype with one fictional supplier and three catalog entries. Voice recognition uses OpenAI when configured. The no-key local option is experimental and requires transcript review. Drafts and customer orders stay on this device. Nothing is automatically sent. Delete removes saved data from this device after a short undo window.”

## Checks before recording

- Run the fixture at `tests/browser-fixtures/delete-undo.js` first: it seeds two saved orders and shortens the undo window to 1.2 s, so the delete, undo and expiry are visible in a few seconds. Use it only on an isolated local origin with a temporary copy of `public/`.
- Record only the actions you have seen work in that pass. The delete, undo and delete-all paths have one manual Tier 4 pass in the audit record and no recorded video.

## Submission

The video needs to be a genuine screen recording of the running app, no longer than 3 minutes, uploaded to YouTube as public or unlisted. Test the final link from a signed-out session before submission. The video has not yet been recorded or uploaded.

Voice testing has resumed at the operator’s request. The latest speaker-to-microphone attempts did not recognize the known recording, and direct OpenAI controls made substantive errors. A live person’s intended order still needs testing before recording a live-microphone demo. A small public human-speech probe showed poor local no-key recognition; do not present that route as reliable.
