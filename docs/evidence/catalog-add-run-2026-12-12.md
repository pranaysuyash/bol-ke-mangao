# Catalog-add browser run — 12 December 2026

T30/OD-K browser verification: the chip Add click-through, the decline path
into the observations inbox, the review-before-save gate on an applied
order, and the reload persistence of added SKUs. Also delivers the
finding-153 capture pair (the provider line visible with the voice-help
disclosure closed and open). Run record for
`tests/browser-fixtures/catalog-add.scenario.mjs` (harness:
`tests/browser-fixtures/cdp-lib.mjs`, reusable for future runs).

## Setup

- Page: `http://127.0.0.1:3111/`, the working tree, no `ASR_URL` (speech
  routes 503; the provider line shows the no-service wording).
- Browser: headless Chrome through the DevTools protocol, 390 × 844 CSS px,
  DPR 2, mobile, isolated temporary profile.
- The transcript path drove every turn (`#transcript` + `#use`); the chip
  Add button was clicked with `element.click()`. Spoken replies were
  switched off so replies render without audio.

## Steps and observed values

| Step | Action | Observed |
| --- | --- | --- |
| 1 | Load | Provider line: "The local service did not answer. This browser will send the recording to its own speech service." |
| 2 | Help closed | Provider line visible (`checkVisibility()`) — capture `provider-line-closed-390.png` |
| 3 | Help open | Provider line still visible — capture `provider-line-open-390.png` (finding 153 pair) |
| 4 | "namak do packet" → Use | Reply ends "Add kar dun?"; chip shows "Add to catalog" (aria-label "Add namak to the catalog") |
| 5 | Click chip Add | Same offer ask — the button starts the same `catalog-add` pending |
| 6 | "nahi" → Use | "Theek hai, add nahi kiya." + observations key now `["namak"]` + the "Noted items" block visible |
| 7 | "namak do packet" → chip Add → "haan" → Use | "Kitne gram wala pack namak mein add karun?" |
| 8 | "500 gram" → Use | "Sharma ji ke draft mein 500 gram namak ke 2 packet." — `namak-500 × 2` applied; badge NOT SAVED — capture `catalog-add-applied-390.png` |
| 9 | Review-readback click → Save | Badge SAVED ON DEVICE; catalog key `bol-ke-mangao-catalog-v1` holds `{"added":[{"name":"namak",…,"provenance":"voice-add"}]}` |
| 10 | Reload → "namak 500 gram ke 3 packet likho" | Applies directly — the added SKU survived the reload through `loadCatalog` — capture `catalog-persist-reload-390.png` |

## What this closes

- **Finding 153**: the capture pair the §11 T2 row claimed now exists
  (`provider-line-{closed,open}-390.png`), cited in backlog §11.
- **T30 browser half**: chip click-through, review-gated save of an added
  item, and decline-to-inbox are driven, not just unit-tested.
- **Catalog persistence across reload**: a runtime-added SKU is orderable
  after a real page reload (the `loadCatalog` startup path).

## Limits

- Buttons were activated with `element.click()`; values were set on the
  transcript field programmatically. No real keyboard, microphone, or
  spoken audio was used (finding 16 still owns the person pass).
- The screen-reader announcement of the offer ask was not checked.
- The run used the no-service provider state; the local-service wording is
  the Docker-mode variant of the same line (finding 112's open-card
  placement is what the pair verifies).
- Two earlier scenario runs failed on scenario bugs (await-in-predicate
  syntax; the save step skipped the review gate; a guessed storage key) —
  the app was not implicated; the final run is the record.

## Re-pin addendum, 12 December 2026 evening (finding 198)

This record's steps 4–10 are **false as written against today's tree**: the
OD-A seed landed ~29 minutes after this run (backlog §26.3: `namak-1000`
seeded in `catalog.js`), so "namak do packet" no longer fires the catalog-add
offer — it routes to the in-catalog pack-size clarification ("1 kilo wale?",
`choose-pack`), as Council 5's captures and probes show. The demo script was
already re-pinned the same day (`submission/DEMO-SCRIPT.md`: "namak is seeded
since OD-A, so the demo word is now jeera"); this record and
`tests/browser-fixtures/catalog-add.scenario.mjs` were not, until now.

**Re-pinned this pass (same day, Council 5 execution):** the scenario's
subject is now **"jeera"** (genuinely out of catalog; probed `itemFor` empty
and the offer fires), every utterance/storage assertion updated, and the
scenario header carries the re-pin note. **Re-run receipt (21/21 OK,
exit 0)** against the working tree at ~19:2x, same setup as the original
(no `ASR_URL`, 390×844 DPR2, isolated temp profile, transcript path, spoken
replies off, port 39999): offer ask OK; chip Add restarts the same offer OK;
decline wording OK; observation `["jeera"]` recorded and the "Noted items"
block visible; pack ask OK; applied "Sharma ji ke draft mein 500 gram jeera
ke 2 packet." with badge NOT SAVED; review→save OK; catalog key holds the
jeera addition; reload → "jeera 500 gram ke 3 packet likho" applies directly.
The historical steps 4–10 above are retained as the 13:20 record of the
pre-seed tree; this addendum is the current truth. Run screenshots landed in
a scratch directory (git-ignored); the cited evidence captures in
`docs/evidence/` are unchanged. The run also exercises the finding-199
`waitFor` contract — every wait now asserts, and a timeout would have failed
the run loudly instead of narrating a phantom (the failure mode that
manufactured Council 5's killed reply-churn observation).

## Re-pin addendum — 12 December 2026 (evening, finding 198)

Step 4 as written above ("namak do packet" → add offer) no longer
reproduces: namak was seeded under OD-A the same day, so the offer
now fires for genuinely uncataloged words (jeera/besan/pg chai —
all probe-verified this evening, suite 318 pass at re-pin). Step 6's
observations block header was renamed "Heard words (catalog
candidates)" (finding 182). The scenario file
(`tests/browser-fixtures/catalog-add.scenario.mjs`) should be read
with jeera substituted for namak; outcomes otherwise stand.
