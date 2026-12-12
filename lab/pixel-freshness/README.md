# Pixel-freshness lab experiment (C-05)

Date: 11 December 2026. Question: do the CSS-rule tests in
`tests/layout-flow.test.js` still match rendered pixels after the draft-status
bar (C-06 Option A+) landed? Rules assert order and placement; this experiment
checks the rendered page once by eye.

## Method

`capture.sh` serves the app on loopback port 39999 and screenshots headless
Chrome. Run it from the repo root; stop the server afterwards.

## Findings (2026-12-11 run)

- `mobile-500-after-bar.png` (500×900, the smallest width macOS headless Chrome
  renders without cropping): mobile task order intact (tabs → record card →
  APP REPLY below), draft-status bar visible at the bottom with
  “0 items · Not saved” and the “Review draft” link, no horizontal overflow,
  no text clipped. The bar does not cover the record card's last text.
- `mobile-390-after-bar.png` (390×844): **capture artifact, not an app defect.**
  Headless Chrome on macOS will not lay out below ~500 CSS px, so the 390px
  screenshot crops the right edge (clipped pill, buttons, status text). The
  500px capture of the same build shows none of that clipping. Do not file a
  390px overflow bug from this file; verify 390px in a real device/browser
  viewport instead.
- Keyboard/DOM pass (live browser, 11 Dec 2026): focus order runs mode tabs →
  “Review draft” link → mic → retry → spoken-replies → help summary → …
  (draft card section reachable after the record card); zero positive
  `tabindex` values; `scrollWidth == innerWidth` (no horizontal overflow at
  desktop width). A VoiceOver speech pass was **not** run and remains owed —
  this experiment covers keyboard/DOM order only.

## Verdict

Rule tests and rendered pixels agree at the smallest capturable width.
Pixel-freshness stays a manual lab check (`capture.sh` + eyeball), not a CI
gate: there is no dependency-free screenshot harness in this repo, and adding
one for a single fixed bar would cost more than it protects. Revisit if layout
gains more moving parts.
