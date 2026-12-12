# Evidence captures — index and hygiene

Date: 11 December 2026. This index exists so a retained capture is never
mistaken for the current UI (audit ISSUE-003, `lab/AUDIT-2026-12-11-v61-run2.md`).
Append new captures here in the same pass that creates them; the ordered work
list stays `../AUDIT_BACKLOG.md`.

## Reading a capture

- `*-before-*` files are historical before-state, kept as evidence of the defect
  they document. They do not depict the current page unless the backlog entry
  for their finding says the work is still open.
- `*-after-*` files are the same region after the fix. `*-compare-*` files put
  before and after in one frame.
- Measurements (pixel positions, viewport) live in `../AUDIT_BACKLOG.md` and
  `../DESIGN_COUNCIL.md`, not in the image files.

## Known superseded frames

| Capture | Finding | Status |
| --- | --- | --- |
| `finding-92-before-mobile.png` (and `finding-92-before-*`, reply-move befores) | 92 mobile order | Superseded 10–11 Dec 2026: counter-mode flex order + shortened record card. Live order is mode tabs → record card → reply → draft (`tests/layout-flow.test.js`). |
| `design-council-2026-12-10-before-*` | 86–94 design pass | Before-state for the 10 Dec fixes; see `../DESIGN_COUNCIL.md`. |
| `finding-90-before-desktop.png` | 90 stretched card | Superseded: `.layout` keeps own card heights. |

## Capture hygiene (ISSUE-004)

- Capture from a clean browser profile/window: no agent or tooling overlays in
  frame. (The retained `finding-92-before-mobile.png` carries a Freebuff badge
  over the logo; the pixels are kept unaltered as historical evidence and the
  flaw is recorded here instead of editing the image.)
- Keep the named region and viewport identical across a before/after pair.
- Scratch captures use `scratch-*.png` (git-ignored); only cited captures stay.

## Families present at writing (11 Dec 2026)

finding-90, finding-92 (+ reply-move), finding-89 status, finding-7 voice
status, design-council 2026-12-10 set, order-items set, state-lane set,
short-record-card set, badge-answer-step set, badge-name-revert-step set,
device-copy set, reply-stop set, `browser-recognition-fallback.png`.

## Families present (12 Dec 2026 append)

`design-council-2026-12-12-cxux-*` (12 frames: restock fresh/draft at 390
and 1280, the namak choose-pack states labelled add-ask/add-pack/
add-applied, decline-inbox, customer fresh/noted, delete-undo) — Council 5
shared evidence. **Reading note:** the `add-*` filenames are historical; on
the tree they captured, namak is a seed SKU, so those frames show the
choose-pack pending and its fixed-point re-ask (reply "1 kilo wale?"), not
the catalog-add offer flow — the flow-success narration in the capture
script was a silent-timeout artifact (finding 199) and the states match the
engine probes line for line. The customer/noted/delete-undo frames show the
states their names say. See `docs/DESIGN_COUNCIL.md` Council 5 and
`docs/reviews/council-5-cxux-2026-12-12.md`.
