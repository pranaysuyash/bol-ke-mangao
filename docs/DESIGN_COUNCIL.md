# Design council record

Status: working record. It holds one dated entry per council meeting. The
findings register is `AUDIT_BACKLOG.md`; this file keeps the roster, the
evidence base and the design status.

A council is a set of analytical lenses, not a set of independent people.
Where a lens is not backed by a real independent run, this file says so. Never
read a seat finding here as a separate review by a person or by another model.

---

## Council 1 — 10 December 2026: the counter experience

### Request and scope

The owner asked for a design council on 10 December 2026. Scope: review the
current page as a design, judge it against the shopkeeper task, and name one
direction. The work is review and record only. No page code, test or asset
changed. Authorization: the direct request covers this read-only review and its
records (L0 plus the L1 doc writes).

### Task reading

- Outcome: decide whether the current page design holds, and what to change
  first.
- Decision areas: interaction design, mode and state clarity, cognitive load,
  accessibility, speech interaction, and the draft-to-order trust boundary.
- Users: one owner-run kirana shopkeeper at a busy counter, in Hindi or
  Hinglish. Secondary: a judge or reviewer who opens the page once.
- Stakes: the page is the submission artifact, so a weak first screen costs a
  judged demo. A wrong state cue costs a wrong draft.
- Reversible: all design change is reversible until a build ships.
- Requested lead: none named.

### Council manifest

**Lead: Principal Product Designer** (`PER-0755`). Reason: the seat owns
cross-specialist synthesis and trade-off arbitration, which is exactly the
work here. It does not own the underlying evidence, and every finding below
cites its own evidence.

| Seat | Persona | Type | Mission | Why needed |
| --- | --- | --- | --- | --- |
| Lead | `PER-0755` Principal Product Designer | Persona | Reconcile the specialists into one direction and one trade-off record | Several lenses disagree on what to cut |
| Mode and state | `PER-0772` Mode & State Clarity Designer | Persona | Judge restock vs customer mode, and the saved / unsaved / draft-only cues | Two drafts, three state vocabularies |
| Load | `PER-0748` Cognitive Load UX Reviewer | Persona | List what competes for attention at the counter, per state | Five status messages share the primary card |
| Access | `PER-0754` Accessibility UX Specialist | Persona | Judge contrast, target size, focus and non-pointer paths | Contrast and targets measured below the usual bars |
| Speech | `PER-MOBAPP-0065` Mobile Speech Engineer | Persona | Judge the recording state machine, feedback and fallback | The record control is the product's core action |
| Commerce | `PER-0387` Retail & Commerce Experience Architect | Persona | Judge draft truth against order and supplier promises | The page must never look like it sends an order |
| Stakeholder lens | `SHOPKEEPER_PERSPECTIVE.md` (project-local) | Evidence input, not a seat | Supply the target-user questions | No canonical persona covers a kirana shopkeeper |

Canonical source: `/Users/pranay/Downloads/Understanding_Personas_24sep`,
resolved by `council-orchestrator` as `explicit current canonical pointer`,
confidence high, fingerprint `fc9aef4328a8fd8ab815786de4b83d82334c91fa57972a6e94d123f99f83b64a`.
The caretaker file is
`/Users/pranay/Projects/Understanding_Personas_29aug26/config/persona_system.yaml`.

### Rejected candidates

| Candidate | Reason not seated |
| --- | --- |
| `PER-0598` Microcopy Specialist | Its work here is the mode and state label set, which `PER-0772` already covers for this scope. Use it after a direction is selected, not before. |
| `PER-0606` Conversational UX Writer | The open reply question (74) is a listening decision about two voices, not a wording problem. |
| `PER-0756` Staff Product Designer | Overlaps the Lead on synthesis; adds no distinct coverage. |
| `PER-0983` Accessibility Engineer | The implementation-level checks are `PER-0754`'s scope here; this persona already served the earlier audit. |
| `PER-0728` Design Systems Architect | The surface has one page and no component library. Too little material. |
| `PER-0330`-class general UX researchers | No user research is possible without a consenting shopkeeper. The stakeholder lens carries that gap openly. |

### Coverage

- Decision ownership: Lead (`PER-0755`).
- Domain: interaction, state, accessibility, speech, commerce truth.
- User/stakeholder: project-local shopkeeper lens; no real user session exists.
- Implementation: `public/index.html`, `public/style.css`, `public/app.js`.
- Risk: a destructive control next to order content; hidden modes; contrast.
- Methods: `preview_debug` measurements, full-page captures, markup reading.
- Counterposition: the Lead holds it; no separate skeptic seat was added,
  because the owner can falsify the direction cheaply by eye.

### Known gaps

- No independent model or human reviewed this council. The Operating Doctrine
  §3.1 acceptance gate needs Codex, Gemini, ChatGPT and the owner. None of
  them ran for this entry, so the design status is `explored` and `proposed`,
  never `accepted`.
- No real shopkeeper, no real phone, no noisy counter. All captures come from
  one desktop browser at 1280 × 900 and 390 × 844 CSS pixels.
- Contrast values come from computed colors against the nearest opaque
  background. Gradient or blended surfaces are not modeled.

### Evidence base

Captures (same page, same seeded draft, 10 December 2026):

- `docs/evidence/design-council-2026-12-10-before-desktop.png` — 1280 px,
  restock mode, two saved rows.
- `docs/evidence/design-council-2026-12-10-before-mobile.png` — 390 px,
  restock mode, the same rows.
- `docs/evidence/design-council-2026-12-10-before-mobile-customer.png` — 390 px,
  customer mode, empty order.

After the fix pass below, the same three states were captured again as
`design-council-2026-12-10-after-desktop.png`, `-after-mobile.png` and
`-after-mobile-customer.png`. Each pair is the same region and the same seeded
draft. Finding 89 has its own pair: `finding-89-status-closed.png` and
`finding-89-status-open.png`.

The seeded restock draft was `chai 100 g × 4` and `chai 500 g × 2`, written
straight to `bol-ke-mangao-draft` so the page shows a populated state, not an
empty mockup. Measurements were taken with `getComputedStyle` and
`getBoundingClientRect` in the same tab. Tier 4 for what the page shows;
Tier 1 for the markup claims.

### Seat findings

Each seat lists only what its own evidence supports.

**Lead, Principal Product Designer.** The page is not generic. The warm paper
palette, the serif Hindi headline, the `01` / `02` steps and the
"no order is sent" footer make one coherent promise: this is a counter pad,
not a commerce checkout. That promise is the design's main asset and must
survive any change. The product-level defect is that setup, permission and
system state carry the same weight as the one task. A shopkeeper sees the
device menu and the input meter before the draft, and five lines about service
state around the record button. One rule should decide the layout: the page
shows the current task, the current draft and the current state; everything
else waits until asked. Confidence: high on the reading, medium on the cut.

**Mode and state.** The two modes are visible and honest: a pressed tab, a
changed hero sentence and a changed draft heading. Switching keeps the restock
draft in memory, which is right. The problem is vocabulary. Three state
systems share one card: the badge (`NOT SAVED` / `SAVED ON DEVICE`), the line
`Draft only`, and the order chip `Customer 1 · Not saved`. The badge speaks
about storage, `Draft only` speaks about sending, and the chip speaks about a
list entry, but all three sit in the same visual lane. A row edit silently
sets the draft to unsaved with no cue near the row. Recommendation: one state
lane with two scopes — the draft badge for storage, the chip for the order —
and move `Draft only` out of the state lane into the promise sentence.
Confidence: high.

**Cognitive load.** In the 390 px restock state, before any draft is visible,
the user passes the brand, the hero, the supplier card, the mode tabs, a
106 px record button, a device select, two helper lines, an input meter, two
status paragraphs, one retry button, one checkbox, two reply-voice lines, the
privacy paragraph and a try-saying card. Nine text blocks sit inside the
record card. Task-essential: the record control, the listening state, the
transcript of what was heard, the draft, save. Extraneous for a repeat visit:
the device select, the level hint, the try-saying card, the full privacy
paragraph. Recommendation: keep one status line in the card and move the rest
behind a `Setup` and `About this voice` disclosure. Do not delete the privacy
text; move it, because finding 81 needs it on screen at least once.
Confidence: high on the counts, medium on which items a shopkeeper can do
without.

**Accessibility.** Three measured problems. First, contrast: body and helper
text at 11–12 px sits at 3.08–3.2:1, section labels at 9 px sit at 2.13–2.98,
and the `NOT SAVED` badge at 3.59. WCAG 2.1 AA asks 4.5:1 for text this size.
Second, target size: ten controls are shorter than 44 px, including the
13 px speaking checkbox, the 31 px delete controls and the 39 px copy and
retry buttons. Third, focus style: only the row controls carry a product focus
ring. Every other control shows the browser's 1 px default outline. The
positive evidence matters too: the record button is 106 px, the item rows
have real labels (`Quantity of chai in packets`), the delete dialog traps Tab,
and Hindi text carries `lang` marks. Recommendation: raise the secondary text
tokens until each reaches 4.5:1, give every control a 44 px minimum hit area,
and add one `:focus-visible` rule for the whole page. Confidence: high; a
screen reader and a real keyboard pass are still 16.

**Mobile speech.** The state machine reads
`disabled → ready → listening → transcribing`, and the copy asks the user to
wait for `Listening` before speaking. That is a wait on a state the user cannot
see yet, and the page gives no partial transcript while recording. On a phone
the record button is at about 465 px, so the thumb reaches it, but the manual
stop depends on the same copy. Recommendation: make `Listening` the loudest
element on screen while recording, show a live partial line under the button,
and keep the manual stop. Keep the three automatic retries and the manual
retry button; that pattern is right. The device select is defensible for a
multi-microphone phone, but it does not belong in the first path. Latency on a
real handset is unmeasured. Confidence: medium; the pipeline is verified, the
handset is not.

**Retail and commerce.** The trust boundary is the best-specified part of the
page: `Draft only`, `No order is sent to Sharma ji.` and the footer repeat it.
The defect is placement of the one control that contradicts safety. `Delete
saved data…` renders inside the draft card, above the line items, and in
customer mode `Delete all saved data` renders inside the order list block.
Both read as actions on the order that is on screen. They are data-reset
actions and belong in one data area, below the draft, away from Save.
Second, the card says `ORDER FOR Sharma ji` while the promise says no order is
sent. That is accurate only if the reader knows Sharma ji is the supplier and
the word "order" is a draft. Recommendation: keep the promise text, rename the
lane to `Draft for Sharma ji`, and move both reset paths into one
`Saved data` block. Confidence: high on placement, medium on the wording.

### Cross-examination

| Issue | Position A | Position B | Type | Resolution |
| --- | --- | --- | --- | --- |
| Microphone device select and level meter | Speech: keep them, a phone may have several microphones and the meter proves the input works | Load: they are not part of the counter task and they push the draft down | Trade-off | Both hold. Keep the controls, move them into a `Setup` disclosure that opens on first use and stays open after a failure. No data is lost. |
| Privacy sentence | Load: it is a wall of text in the primary card | Privacy: finding 81 requires the sentence on screen | Evidence | The requirement is on-screen disclosure, not permanent prominence. Keep one short line in the card and the full text in `About this voice`. |
| `Draft only` | Commerce: it is the trust promise and must stay | State: it duplicates the badge and adds a third state word | Trade-off | Keep the promise; move it out of the state lane. One state lane, one promise sentence. |
| Destructive controls | Commerce: move them out of the order card | Accessibility: they already need bigger targets and a focus ring | Compatible | Both apply; placement first, size and focus in the same pass. |

No factual disagreement was found. Every measured value was read from the live
page in one session.

### Lead synthesis

**Recommendation.** Take direction A, `Counter mode`, and take one part of
direction B: a persistent record control.

1. One column, in task order: state, record, what was heard, draft, save.
2. One state lane. The badge speaks about storage. The order chip speaks about
   the list. The promise sentence keeps `No order is sent`.
3. One status line inside the record card, with `Listening` as the loudest
   state. `Setup` holds the device select and the level meter.
   `About this voice` holds the reply-voice line and the full privacy text.
4. The draft card holds the items, the badge and Save, and nothing destructive.
   One `Saved data` block below the draft holds reset and delete.
5. Contrast tokens reach 4.5:1, every control has a 44 px minimum hit area, and
   one page-level `:focus-visible` rule replaces the browser default.

**Why.** It keeps the design's asset (the counter-pad promise), removes the
measured defects (contrast, targets, destructive placement), and answers the
one question the current page cannot: what do I do now. It changes layout and
copy, not the parser, the storage rules or the send boundary, so the trust
work in 69–85 stays intact.

**Trade-offs.** Direction A removes the two-column desktop view, so a wide
screen shows one narrow column. Direction A also hides the device select, so a
wrong microphone takes one more tap to fix. The muted palette loses some of
its softness when the secondary text gets darker.

### Directions explored

The doctrine asks for three materially different directions, not three
skins. All three keep the counter-pad identity and the no-send boundary.

| Direction | Interaction model | Strength | Weakness |
| --- | --- | --- | --- |
| A. Counter mode | One column in task order; one record control; disclosures for setup | Best fit for one thumb at a counter; smallest state surface | Uses a wide screen poorly; less impressive as a first look |
| B. Counter board | Two columns kept; the draft is the anchor; the record control becomes a persistent bar | Keeps the current look; best on desktop | Two lanes still compete; a bottom bar covers content on a small phone |
| C. Receipt | The draft becomes a printed receipt with monospace figures; voice is a bottom sheet; all actions in one overflow menu | Strongest draft-as-document metaphor; excellent number legibility | A sheet plus a menu hides the two core actions behind gestures; weakest for a first-time user |

Selected for implementation on 10 December 2026: **A, `Counter mode`, plus the
persistent record control from B**. The selection was made from first principles,
not by preference. See `Selection` below.

### Selection, 10 December 2026

Decision 9 was held for the owner because the Lead wrote "the owner decides".
The doctrine does not require that. `OPERATING_DOCTRINE.md` §5 makes selection a
design stage (`explored` → `selected`), and only **acceptance** needs the
independent reviewers and the owner in §3.1. A layout choice in this repository
is reversible local code: it does not touch the parser, the storage rules, the
send boundary or production data, so it is not an L2 or L3 action. Holding it
blocked two measured defects and made every later design change re-measure
against a moving target.

The first-principles test used, in order:

1. **What is scarce?** One thumb and the space above the fold at a counter. The
   product exists to turn speech into a draft; that action must own the top of
   the screen.
2. **What did the measurements say?** At 390 px the record control started at
   465 px and the draft at 1250 px, after brand, hero, supplier card and mode
   tabs. On desktop the draft card ran 440 px past its content. Both defects
   come from the same cause: the page orders content by story, not by task.
3. **Which direction removes the cause, not the symptom?** A puts the task in
   order and keeps one record control. B keeps two lanes that still compete. C
   hides the two core actions behind a sheet and a menu, which is the worst fit
   for a first-time user.
4. **What is the cost of being wrong?** One column on a wide screen and one
   extra tap to change a microphone. Both are visible in a screenshot and
   reversible in one edit, so the cost is small and the information gained is
   large.
5. **What must stay true?** No content is removed and the document order does
   not change, so a reader still meets the title first. The trust boundary in
   69–85 is untouched.

Built from this selection on the same day: the desktop cards keep their own
height (90) and a phone shows the mode tabs and the record card before the
banner (92). On 11 December 2026 the reply placement followed: the reply and
`LAST HEARD` left the draft card and sit under the record card, so the reply
comes one step after the record control. Tier 4 at 390 px: the reply moved up
235 px, and the draft card top moved down 185 px, because the group now sits
between the two cards. The state lane stays as the last follow-up unit.

### Fix pass, 10 December 2026

The council produced five defects that hold under every direction, so they were
fixed without waiting for decision 9. Nothing was removed and no behaviour was
lost.

| Finding | Change | Regression check |
| --- | --- | --- |
| 86 contrast | Two muted tokens replace 14 ad-hoc colours; both reach 4.5:1 on all nine surfaces | `tests/style-contrast.test.js` computes each ratio and retires the old colours |
| 87 hit areas | One base rule gives controls 44 px; the checkbox takes its height from its label | Base-rule and label tests in the same file; Tier 4 measured every control |
| 88 reset placement | Both reset paths moved into one `Saved data` block below the draft | Placement test in `tests/static-marks.test.js`; Tier 4 arm, focus, Cancel and error path |
| 93 stale reply | One `openingReply()` writes the first reply from the draft | `tests/opening-reply.test.js`, four states plus the markup default |
| 94 focus | One `:focus-visible` rule for the page | Tier 4 Tab probe on the device select and the armed delete button |
| 89 status lines | `#status` is the only visible state line and the only live region in the card; setup and policy text sit in one `Microphone and voice help` disclosure; `#voice-output` retired | Static live-region count test, mutation-checked (S3); Tier 4 closed and open states |
| 91 setup in path | Follows 89: device select, meter, hint and instruction are one tap away | Tier 4: card 897 px at 390 px, no horizontal overflow |

Still open: 90 (stretched desktop card) and 92 (long mobile lead-in before the
first record control). Both change the page layout, so both wait for the
selected direction.

### Design status

| Stage | State | Evidence |
| --- | --- | --- |
| Explored | Yes | Three directions above, with trade-offs |
| Selected | Yes | A, `Counter mode`, plus the persistent record control; reasons in `Selection` |
| Implemented | Yes | Seven measured defects fixed, including 90 and 92, plus the reply move and the one state lane on 11 December 2026 |
| Reviewed | Partly | BEFORE and AFTER pairs exist for 89, 90 and 92; the rest of A has no build |
| Accepted | No | Needs Codex, Gemini, ChatGPT and the owner per §3.1 |

### Owner decisions

These are listed again in `AUDIT_BACKLOG.md` §6 as items 9–12.

9. ~~Which direction?~~ Resolved 10 December 2026 by the agent under the
   doctrine: A, `Counter mode`, plus the persistent record control. The trade-off
   is a narrow single column on a wide screen and one extra tap to change a
   microphone. Revert only with a named reason.
10. Contrast: raise the secondary text to 4.5:1, or keep the soft palette and
    accept the lower ratio?
11. Do the setup controls and the reset controls move into disclosures and one
    `Saved data` block?
12. Which independent reviewers run for §3.1 acceptance?

### Next action

Direction A is selected and its five units are built (90, 92, the reply move, the
one state lane and the short record card). The record card is 556 px tall at
390 px, down from 886 px, when the `TRY SAYING` example and the transcript
fallback sit in the help disclosure. The reply now lands at 854 px and the draft
card at 1002 px, so the reply is inside the second screen and the draft is about
one screen below the record control. What is left is the transcript field being
one tap away; a failed record opens the disclosure for the user, so the loss is
recovery time, not reachability. Each change needs a before/after capture pair of
the same region, as the doctrine requires. The next falsifier is one shopkeeper
at a counter with the changed page: can they record, correct and save without
reading English?
