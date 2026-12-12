# Badge step: retyping the stored customer name — 11 December 2026

The saved-word rule covers the whole record since findings 98 and 102. This note
records the page check and the capture pair.

## Setup

- Page: `http://127.0.0.1:3111/` (working tree) and `http://127.0.0.1:3112/`
  (static `public/` from `HEAD` `bac3a4a`).
- Browser: headless Chrome 158.0.8127.108 through the DevTools protocol,
  390 × 844 CSS px, DPR 2, mobile.
- One saved customer order in `localStorage` on both origins: `uid`
  `fixture-anita`, name `Anita`, note empty, rows `chai 100 g × 4`.
- Steps on both pages: open Customer order, select Anita, type `Ravi` into
  Customer name, then type `Anita` back. The screenshot is taken after the
  revert, scrolled to the top of the order card.
- Input was scripted with `input` events. The name field was typed into, not
  spoken.

## What the page showed

| Point | Badge | Customer chip | Stored name |
| --- | --- | --- | --- |
| Load (both) | `SAVED ON DEVICE` | `Anita · Saved` | Anita |
| After typing `Ravi` (both) | `NOT SAVED` | `Ravi · Not saved` | Anita |
| After typing `Anita` back, `HEAD` | `NOT SAVED` | `Anita · Not saved` | Anita |
| After typing `Anita` back, working tree | `SAVED ON DEVICE` | `Anita · Saved` | Anita |

The `HEAD` page dropped the copy on the name edit, so the word could not come
back. The working tree compares the whole record, so the stored name restores
the word with no save. No row changed on either page.

## Quantity reply

On the working tree, in the same saved order:

| Step | Badge | Reply |
| --- | --- | --- |
| Quantity 4 → 7 | `NOT SAVED` | `Quantity changed on screen. Save the draft again.` |
| Quantity 7 → 4 | `SAVED ON DEVICE` | `Quantity changed on screen. The draft matches the copy on this device again.` |

The reply follows the badge in both directions (99).

## No-change answer

The command `chai 100 gram 4 packet` was typed into the Transcript field and
sent with **Use transcript**. No microphone was used, and spoken replies were on
but not measured.

| Before | After the answer |
| --- | --- |
| Badge `SAVED ON DEVICE` | Badge `SAVED ON DEVICE` |
| Review button hidden | Review button hidden |
| Save enabled | Save enabled |

Reply after the answer: `Customer draft mein 100 gram chai ke 4 packet.` The
draft was unchanged, so the turn did not ask for a review and did not block Save
(96, 101). Pressing Save wrote the same rows again; storage stayed `chai × 4`.

## Images

- `badge-name-revert-step-before-mobile.png` — `HEAD`, after the revert.
- `badge-name-revert-step-after-mobile.png` — working tree, after the revert.
- `badge-name-revert-step-compare-mobile.png` — the two side by side.

## Limits

- Scripted `input` events, not a real keyboard. The name was typed, not spoken.
- One browser, one machine, one viewport. No screen reader.
- The text is English UI with Hindi replies; no rendering check on a real phone.
