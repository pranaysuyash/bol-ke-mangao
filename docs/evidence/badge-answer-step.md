# Badge at the ambiguous-answer step — 11 December 2026

This note records one before/after pair for finding 95. It shows the same region,
the same draft and the same two typed commands on the live page.

## Setup

- Page: `http://127.0.0.1:3112/` (the `public/` tree from `HEAD`, `bac3a4a`) and
  `http://127.0.0.1:3111/` (the working tree). Both servers ran with no
  `ASR_URL`, so the speech service was offline.
- Browser: headless Chrome 158.0.8127.108 through the DevTools protocol, with
  `Emulation.setDeviceMetricsOverride`: 390 × 844 CSS px, DPR 2, mobile.
- Draft: `bol-ke-mangao-draft` seeded with
  `{id:"sharma-draft", rows:[{id:"chai-100", name:"chai", pack:100, unit:"g",
  quantity:4}]}`, then a reload. The badge read `SAVED ON DEVICE` on both pages
  before the commands.
- Spoken replies were switched off in both runs, so the reply text stays on
  screen and no audio wait changes the steps. This affects the status line only,
  not the badge or the reply.
- Commands, typed into `#transcript` and applied with `Use transcript`:
  1. `chai 4 packet` → the page asks `100 gram wale ya 500 gram wale?`
  2. `100 gram` → the answer step in the capture.

## Measured values at the answer step

| Value | Before (`HEAD`) | After (working tree) |
| --- | --- | --- |
| Badge `#save-state` | `NOT SAVED` | `SAVED ON DEVICE` |
| Reply `#reply` | `100 gram chai ke 4 packet.` | `100 gram chai ke 4 packet.` |
| Status `#status` | `Spoken replies are off. Review the draft on screen and confirm before saving.` | `Spoken replies are off. Read the reply on screen.` |
| Draft row | `chai × 100 g` | `chai × 100 g` |
| Review control shown | yes | no |
| Save control disabled | no | no |
| `#reply` top on the page | 854 px | 836 px |
| Draft card top | 981.7 px | 963.7 px |
| Badge box | x 274.9, y 1010.2, 78.1 × 23 px | x 239.5, y 992.2, 113.5 × 23 px |

The 18 px upward shift of the reply and the card comes from the hidden review
control: the answer no longer sets `needsReadback` because the rows did not
change (96). The badge box is wider after the change because the word is longer.

The question step measured the same on both pages: badge `SAVED ON DEVICE`,
reply `100 gram wale ya 500 gram wale?`.

## Capture

- Crop: 390 × 218 CSS px, `x = 0`, `y = 834` before and `y = 816` after, so each
  crop runs from above `#reply` to below the badge. Output is 780 × 436 px at
  DPR 2, not resized.
- `badge-answer-step-before-mobile.png` — SHA-256 `ef424ae7b03fbfe5…`
- `badge-answer-step-after-mobile.png` — SHA-256 `43c3095c1ca8e627…`
- `badge-answer-step-compare-mobile.png` — the pair side by side with a white
  border and a label under each half.

## Limits

- The commands were typed, not spoken. The microphone and the recogniser were
  not part of this check.
- One browser, one machine, one viewport. No second device.
- Spoken replies were off, so the spoken path and its status were not captured.
- The page was not scrolled by hand; the capture used `captureBeyondViewport`
  and the measured page positions.
