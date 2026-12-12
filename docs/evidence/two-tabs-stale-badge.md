# Two tabs against one saved record — 11 December 2026

Finding 97 says the badge describes the copy this tab last read or wrote, not
the current device copy. This run measured that with two real tabs.

## Setup

- Two tabs on `http://127.0.0.1:3111/`, headless Chrome, 390 × 844 CSS px,
  DPR 2. Both loaded the same saved customer order: Anita, `chai 100 g × 4`.
- Tab A changed the quantity to 6 on screen, reviewed and saved.
- Tab B did nothing until the steps below.
- Typing and quantity changes were scripted `input` / `change` events.

## What each tab showed

| Point | Tab A | Tab B | Device storage |
| --- | --- | --- | --- |
| Both loaded | `SAVED ON DEVICE`, 4 | `SAVED ON DEVICE`, 4 | Anita, 4 |
| A changed to 6 | `NOT SAVED`, 6 | unchanged | Anita, 4 |
| A saved | `SAVED ON DEVICE`, 6 | `SAVED ON DEVICE`, 4 (stale) | Anita, 6 |
| B set its quantity to 6 | — | `NOT SAVED`, 6 (it matches the device) | Anita, 6 |
| B pressed Save | — | `Draft not saved. Check device storage or another open tab.` Work kept on screen. | Anita, 6 |

Tab B did not react to A's save at any point. There is no `storage` event
listener in `public/app.js`.

Two wrong words, in both directions:

1. B claimed `SAVED ON DEVICE` while the device held a different record.
2. B showed `NOT SAVED` on a draft that was equal to the device record, because
   its copy was old.

The write guard held: B's save was refused, the draft stayed on screen, and the
stored record did not change. No work was lost.

## Images

- `two-tabs-stale-badge-mobile.png` — tab B claims saved with 4 while the device
  holds 6.
- `two-tabs-write-refused-mobile.png` — tab B after the refused save.

## Options for the owner

- **A. Listen for the storage key.** On a `storage` event for the customer key:
  if this tab has no unsaved change, read the records again and rebuild that
  record's copy, so the badge tells the truth; if this tab has unsaved work,
  keep the draft and show one honest line that the device changed in another
  tab. Small, browser-native, and it fixes both wrong words. Needs one sentence
  and tests.
- **B. Check on focus.** Compare on `visibilitychange` instead of an event. Same
  effect while the tab is looked at, one less listener, but a tab in the
  background stays stale until it is focused.
- **C. Keep the guard, document the word.** The write guard already prevents a
  lost update. The cost is a badge that can lie until a save is attempted.

Recommendation: A, with the silent rebuild only when the tab has no unsaved
work. The badge is a claim about the device; two tabs should not make it false
while the tab is on screen.

## Limits

- Two tabs, one browser, one viewport. Not two windows on two screens.
- The storage write was one record. A second tab that saves a different record
  was not tested.
- No reload of tab B was timed or checked after the refusal.
