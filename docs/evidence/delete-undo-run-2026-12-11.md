# Delete, undo and delete-all fixture run — 11 December 2026

Finding 105 asked for one real run of `tests/browser-fixtures/delete-undo.js`.
This note records it.

## Setup

- Page: `http://127.0.0.1:3111/`, the working tree, no `ASR_URL`.
- Browser: headless Chrome 158.0.8127.108 through the DevTools protocol,
  390 × 844 CSS px, DPR 2, mobile.
- The fixture was injected with `Page.addScriptToEvaluateOnNewDocument` before
  `app.js` loaded. It seeds two saved customer orders (Anita, Ravi) and one saved
  restock draft, and shortens the undo window from 10 s to 1.2 s.
- Buttons were activated with `element.click()`; the storage keys and the page
  were read after each step.

## Steps and observed values

| Step | Action | Chips | Undo row | Reply | Stored names | Restock rows |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Load | Anita · Saved, Ravi · Saved | hidden | `Draft mein 1 item hai, aur yeh isi device par save hai…` | Anita, Ravi | 1 |
| 2 | Switch to Customer order | same | hidden | same | Anita, Ravi | 1 |
| 3 | Select Ravi | same | hidden | `Customer ka item batayein…` | Anita, Ravi | 1 |
| 4 | Delete Ravi | Anita · Saved | `Ravi deleted from this device.` | `Order deleted from this device. Nothing was sent.` | Anita | 1 |
| 5 | Undo | Anita, Ravi | hidden | `Order restored on this device.` | Anita, Ravi | 1 |
| 6 | Delete again, wait 1.6 s | Anita · Saved | hidden after 1.2 s | `Order deleted from this device. Nothing was sent.` | Anita | 1 |
| 7 | Click the hidden undo button | unchanged | hidden | unchanged | Anita | 1 |
| 8 | Arm Delete all saved data | Anita · Saved | hidden | unchanged | Anita | 1 |
| 9 | Cancel | unchanged | hidden | unchanged | Anita | 1 |
| 10 | Arm and confirm | Customer 1 · Not saved | hidden | `Saved data deleted from this device. Nothing was sent.` | none (`null`) | none (`null`) |

Arming put focus on `delete-all-yes`; Cancel returned it to `delete-all`. The
confirm row was visible at steps 8 and 10 only.

The status line kept the fixed sentence `Undo stays available for 10 seconds.`
The fixture changes the timer, not the sentence, so the text is expected to
disagree with the short window in this run.

## Limits

- The buttons were activated by script, not by a mouse or a keyboard. Finding 16
  still needs a person at the keyboard.
- One browser, one machine, one viewport. No screen reader.
- The undo expiry was shortened by the fixture; the production window was not
  waited on.
