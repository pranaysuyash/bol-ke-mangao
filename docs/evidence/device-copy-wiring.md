# Device-copy wiring on the page — 11 December 2026

The copy module and the engine have unit tests, but the wiring between the page,
storage and the engine had only static checks. This note records one real run of
that wiring.

## Setup

- Page: `http://127.0.0.1:3111/`, working tree, no `ASR_URL`.
- Browser: headless Chrome 158.0.8127.108 through the DevTools protocol,
  390 × 844 CSS px, DPR 2, mobile.
- Seeded `localStorage` with one saved customer order: `uid` `fixture-anita`,
  name `Anita`, note empty, rows `chai 100 g × 4`.
- Typing was scripted with `input` events; the row edit used the quantity field's
  `change` event. No microphone.

## Points and values

| Point | Badge | Chip | Name | Stored | Reply |
| --- | --- | --- | --- | --- | --- |
| Load | `SAVED ON DEVICE` | `Anita · Saved` | Anita | Anita, 4 | saved-draft line |
| Name edit to `Ravi` | `NOT SAVED` | `Ravi · Not saved` | Ravi | Anita, 4 | unchanged |
| Save | `SAVED ON DEVICE` | `Ravi · Saved` | Ravi | Ravi, 4 | `Customer ka draft isi device par save ho gaya…` |
| Reload, then Customer order | `SAVED ON DEVICE` | `Ravi · Saved` | Ravi | Ravi, 4 | saved-draft line |
| Quantity 4 → 7 | `NOT SAVED` | `Ravi · Not saved` | Ravi | Ravi, 4 | `Quantity changed on screen. Save the draft again.` |
| Quantity 7 → 4 | `SAVED ON DEVICE` | `Ravi · Saved` | Ravi | Ravi, 4 | `Quantity changed on screen. The draft matches the copy on this device again.` |
| Name input with the stored value | `SAVED ON DEVICE` | `Ravi · Saved` | Ravi | Ravi, 4 | unchanged |

The reload point matters most: the page had no copy in memory, so it rebuilt
the copy from the stored record and the badge read saved again with no write.
The row points show that the badge follows the content in both directions, and
that the copy written by Save covers the name as well as the rows.

## Console

Six `503` responses appeared: `/api/speech-config` retries and the save reply's
`/api/speak`. Both services are off in this run. There were no script errors.

## Images

- `device-copy-after-save-mobile.png`
- `device-copy-after-reload-mobile.png`
- `device-copy-name-edit-mobile.png`
- `device-copy-row-back-mobile.png`

## Limits

- Scripted input, not a real keyboard. No screen reader.
- One browser, one tab, one viewport. Cross-tab staleness (97) was not tested.
- The voice service was off, so the save reply fell back to the "audio
  unavailable" line.
