# Two-tab storage truth — runtime rerun — 12 December 2026

Finding 97's runtime verification (task T7 close-out, acceptance script from
the 97 record and Council 4's plan). Two tabs of the real page in one
headless Chrome (shared localStorage), driven through the DevTools protocol
via `tests/browser-fixtures/cdp-lib.mjs` (multi-tab harness: `launchBrowser()`
+ `browser.newPage()`). Scenario: `tests/browser-fixtures/two-tabs.scenario.mjs`.

## Result

**23/23 steps pass** (full clean run recorded this date; the suite also
passed an earlier identical run). The Step table below is the acceptance
contract from `two-tabs-stale-badge.md` plus the extended cases from the
Council-4 plan.

## Steps and observed values

| Step | Action | Observed |
| --- | --- | --- |
| 1–3 | A and B load; spoken replies off (headless has no voices — a browser-voice fallback can hold the turn's busy flag until the finding-44 watchdog) | both tabs ready |
| 4 | A: customer order "Anita", "chai 100 gram ke 4 packet likho", review, save | badge SAVED; storage holds qty 4 |
| 5 | B (clean, loaded before the save) receives the customer-key event → rebuild | B's customer list shows "Anita" — **direction 1 OK** |
| 6 | B switches to customer mode | B's row input reads 4 |
| 8 | A edits 4 → 6 on screen (verified edit: badge must leave SAVED), saves | badge SAVED; storage qty 6 |
| 9 | B (clean) rebuilds again | B's row input reads 6 — **direction 2 OK** |
| 10–11 | B edits 6 → 7 (verified), leaves it unsaved | badge NOT SAVED; input 7 |
| 12 | A saves 8 while B has unsaved work | B's status: "Saved orders changed in another tab. This draft is preserved…" — **notify OK** |
| 13–14 | B keeps its own 7; B clicks Save | stale save **refused** (snapshot guard); draft preserved — **both OK** |
| 15–16 | Storage holds 8; B reloads | B returns in restock mode (mode is not persisted), switches to customer, sees the stored 8 — **OK** |
| 17 | B clicks Save (idempotent re-save of the stored draft) | badge SAVED — **OK** |
| 18 | A: Delete all saved data (both keys → null-key event), B clean | B rebuilds to the empty state ("Customer 1 · Not saved") — **OK** |
| 19–20 | B types a name (unsaved); A saves "Ravi" (null-key → customer event) | B notified again, typed name preserved — **OK** |

Captures: `two-tabs-rebuild-390.png`, `two-tabs-notify-390.png`,
`two-tabs-nullkey-390.png` (this run, `docs/evidence/`).

## What this closes

- **Finding 97, runtime half**: both wrong-word directions from the original
  record are fixed in a real two-tab run — the clean tab rebuilds and
  corrects its badge in both directions; the tab with unsaved work is
  notified and nothing it owns is touched; its stale save is refused by the
  snapshot guard with the draft intact; a rebuild (or reload) restores a
  working save. The null-key delete-all branch behaves the same with B clean
  and with B unsaved.
- **T7 acceptance criteria** (backlog §9.5): met at Tier 4, this date.

## Fixture notes (for the next runner)

- Synthetic `change` dispatches on a row input occasionally land on a node
  the next render replaces — the fixture verifies each edit by badge
  (NOT SAVED) and retries on a fresh query. Detached-node dispatches still
  fire the closure, so the retry is about render timing, not the trust gate.
- Headless has no speech voices: a browser-voice fallback can hold a turn's
  busy flag until the finding-44 watchdog. Spoken replies go off at load.
- First-run debugging produced three scenario-side bugs (a `waitFor`
  wrapping a Node-side helper — serialized into the page and always false;
  a stale-variable crash surfaced through `process.exit(0)` in the finally
  block; a duplicate delete-all block). The app was not implicated in any
  of them; the app-side behavior matched the recorded design at every probe.

## Limits

- Two CDP-driven tabs, scripted clicks/typing — not two human operators.
- The customer-key path is exercised; the restock-key cross-tab staleness
  remains the documented OD-D residual (finding 26 family).
- Storage events were verified delivered (instrumented runs logged every
  delivery) — but the underlying write→deliver chain is Chrome's, not ours.

## Suite state at run time

The working tree's node suite was mid-landing of a second parallel batch
(catalog growth: a chini 250 g pack) — 3 tests red at run time, including
one of this session's own fixtures (finding 156's pinned reply text, altered
by the new pack sizes). Reconciliation of that batch is the next session's
first task.

## Addendum — full-pass run after the catalog growth (12 December 2026, late)

After the OD-A catalog batch landed (chai 100/250/500, chini + namak/atta
loose entries, brand lines), the scenario was re-pinned and re-run:
**24/24 steps OK**, now against the grown catalog. Two corrections to this
record and the register:

1. **Finding 200 retracted as an app defect.** The step-12 "silent loss"
   signature (badge SAVED, storage unchanged, no cross-tab event) was
   caused by the scenario's own `setQuantity` dispatching only an `input`
   event while the row field listens on `change` (app.js:113) — the edit
   never entered state, the Save click truthfully re-wrote the identical
   draft, and Chrome correctly fired no cross-tab event. Fixed by
   dispatching both events (mirroring the harness `setValue`); the step now
   registers on attempt 1 and the notify/preserve branch passes
   deterministically. The product never lost an edit — the fixture failed
   to deliver it. (The badge's truthful SAVED is itself evidence the
   finding-95 content rule held under the fixture's own error.)
2. **Finding 169's headless-speech note extended:** the same run series
   showed the browser-voice fallback's completion timing is
   nondeterministic in headless (sometimes errors fast, sometimes holds to
   the watchdog) — spoken replies off at load remains the required fixture
   posture.

Step numbering in the scenario now separates the verified-edit records
(steps 8, 11, 12 "registered") from the flow records.
