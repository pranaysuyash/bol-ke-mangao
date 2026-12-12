# Bol Ke Mangao — demonstration plan

Target: 2 minutes or less, recorded in one continuous take after a real voice check is completed. The judge must see the actual app running. Do not label transcript fallback as live microphone recognition.

## Before recording

- Open http://localhost:3000 with Docker running. Use a browser that supports microphone recording and a working microphone. Routing is local-first: the local Shruti service transcribes first and every transcript needs review; the browser's own recogniser is next if the local service is down, then the typed field. OpenAI is used only when an operator has explicitly enabled the budgeted fallback for an empty local result — the provider line in the open record card says which engine will receive audio.
- Test the exact phrases below before recording. Review the transcript and spoken reply. If recognition is unreliable, record the fallback as such and do not claim native microphone accuracy.
- Use a fresh browser profile/origin or a clean draft only if already empty; do not delete personal browser data. Avoid showing other browser tabs or private information.

## Script and on-screen actions

**0:00–0:15 — Problem.** “A kirana shopkeeper notices low stock while serving customers, but may only prepare the reorder later. Bol Ke Mangao helps capture a reviewable draft by voice.” Show the empty draft and fictional supplier Sharma ji.

**0:15–0:40 — Add.** Tap Start recording, wait for Listening, then say: “Chai ke sau gram wale chaar packet aur paanch sau gram wale do packet likho.” Tap Stop recording. Show the transcript, readback and the two draft rows, 100 g × 4 and 500 g × 2. If the microphone fails, show the same phrase through “Use transcript” and explicitly say it is fallback.

**0:40–1:00 — Clarify.** Say: “Chai teen kar do.” Show the prompt asking which pack, and that both quantities remain unchanged. Say: “Sau gram wale.” Show 100 g × 3 and 500 g × 2 and the reply.

**1:00–1:15 — Save and hand off.** Say: “Draft save karo.” Show the saved status and the message that nothing was sent to Sharma ji. Click “Copy draft text” and paste into a visible text field: the owner hands the draft onward; the app itself sends nothing. Refresh once and show the quantities restored in the same browser.

**1:15–1:40 — Customer order, delete and undo.** Select “Customer order”, click “+ New order”, type Anita in Customer name, and add one item through the transcript field (say that this typed step is not microphone recognition). Save with “draft save karo”. Then click “Delete this order” and show the reply and the Undo row. Click “Undo” and show the order back in the list. Optionally show “Delete all saved data” armed and cancelled. The Undo offer ends after ten seconds. Do not show a real customer name.

**1:20–1:40 — Teach the catalog a new item (OD-K).** “Say something the catalog doesn’t have yet — ‘jeera do packet’. The app asks ‘Add kar dun?’ — say ‘haan’, then a pack size: ‘500 gram’. It adds jeera to the catalog and finishes the order: ‘500 gram jeera ke 2 packet.’ Say ‘jeera 500 gram ke 2 packet’ again — no question the second time. Decline with ‘nahi’ or ‘cancel’ and nothing is added; the word is remembered in a small on-device list so the catalog grows from what this shop actually says.” (Re-probed 12 Dec 2026: namak is seeded since OD-A, so the demo word is now jeera.)

**1:40–1:50 — A customer asks for something you do not stock (noted rows).** In the customer order, type “besan ke 3 packet” into the transcript field and press Use transcript — the app asks “Add kar dun?”. Answer “nahi”: the ask stays as a dashed **Noted** row (what the customer wanted, not a stock line — it never counts as an item). Its **Add** button starts the same catalog-add flow if you change your mind; **Remove** deletes it. Nothing is counted or ordered until you add the item yourself.

**1:50–2:00 — Boundaries.** “This is a small prototype with one fictional supplier and fifteen seeded catalog entries (chai, chini, namak, atta, dal, tel, biscuit, tata chai, lipton chai, tata namak, aashirvaad atta, tata dal, fortune tel, parle biscuit, britannia biscuit), plus items you teach it live. Brand names you speak are recorded as their own lines — ‘tata chai’ is not generic chai. Speech is local-first with a budgeted, operator-enabled cloud fallback; if the local service is down, this browser’s own speech engine listens automatically. Every transcript needs review before it can change a draft. Drafts and customer orders stay on this device unless you copy or download them yourself. Nothing is automatically sent. Delete removes saved data from this device after a short undo window. Two products with explicit pack sizes work in one sentence; a count-first form asks for pack sizes one product at a time. Anchored corrections work when they name the current state — ‘chaar nahi, chhe kar do’ (sets the matching row to six), ‘das aur jod do’ on a single-line draft, ‘pehle wala hata do’ removing a draft row (saved data still deletes only via the on-screen confirm) — re-probed 12 December 2026 against the live engine. Anything ambiguous still refuses and changes nothing; that refusal is deliberate, not a silent wrong order.”

## Checks before recording

- Run the fixture at `tests/browser-fixtures/delete-undo.js` first: it seeds two saved orders and shortens the undo window to 1.2 s, so the delete, undo and expiry are visible in a few seconds. Use it only on an isolated local origin with a temporary copy of `public/`.
- Record only the actions you have seen work in that pass. The delete, undo and delete-all paths have one manual Tier 4 pass in the audit record and no recorded video.

## Submission

The video needs to be a genuine screen recording of the running app, no longer than 3 minutes, uploaded to YouTube as public or unlisted. Test the final link from a signed-out session before submission. The video has not yet been recorded or uploaded.

Voice testing has resumed at the operator’s request. The latest speaker-to-microphone attempts did not recognize the known recording, and direct OpenAI controls made substantive errors. A live person’s intended order still needs testing before recording a live-microphone demo. A small public human-speech probe showed poor local no-key recognition; do not present that route as reliable.
