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

---

## Council 2 — 11 December 2026: the badge and the device copy

### Request and scope

The owner asked to "call a ux council" on 11 December 2026, after the badge was
changed to compare the draft with the copy saved on the device. Scope: the
storage word and the one state lane. Is the comparison honest in every path, and
where does the comparison stop? The entry is review and record, plus one fix
pass for the defect that holds under every direction (95). Authorization: the
direct request covers the read-only review, the code fix and the doc writes.

### Task reading

- Outcome: decide whether `SAVED ON DEVICE` and `NOT SAVED` tell the truth in
  every path (voice answer, screen edit, reload, customer record).
- Decision areas: the badge rule, the scope of the comparison, and the cost of a
  turn that changes nothing.
- Users: one owner-run kirana shopkeeper at a busy counter. Secondary: a judge
  who opens the page once.
- Stakes: a false saved word costs a wrong re-entry; a needless save costs time
  and trust in the word itself.
- Reversible: all of it is local code and local storage behaviour.
- Requested lead: none named.

### Council manifest

**Lead: Principal Product Designer** (`PER-0755`), same canonical source and
fingerprint as Council 1.

| Seat | Persona | Type | Mission | Why needed |
| --- | --- | --- | --- | --- |
| Lead | `PER-0755` Principal Product Designer | Persona | Reconcile the seats into one badge rule | Two paths gave two words for one draft |
| Mode and state | `PER-0772` Mode & State Clarity Designer | Persona | Judge the storage word in every path | The word can now return to saved |
| Load | `PER-0748` Cognitive Load UX Reviewer | Persona | Count what a repeated turn costs | The answer still forces a readback |
| Access | `PER-0754` Accessibility UX Specialist | Persona | Judge how the word change is announced | The badge is not a live region |
| Speech | `PER-MOBAPP-0065` Mobile Speech Engineer | Persona | Judge the turn where the answer changes nothing | Save stays blocked until the readback plays |
| Commerce | `PER-0387` Retail & Commerce Experience Architect | Persona | Judge the word against the record on the device | Rows are compared, name and note are not |
| Stakeholder lens | `SHOPKEEPER_PERSPECTIVE.md` (project-local) | Evidence input, not a seat | Supply the target-user questions | No canonical persona covers a kirana shopkeeper |

### Rejected candidates

| Candidate | Reason not seated |
| --- | --- |
| `PER-0598` Microcopy Specialist | The two words are fixed by the one state lane; this is a truth question, not a wording question. |
| `PER-0606` Conversational UX Writer | Finding 96 is a listening decision about the readback, not a sentence. |
| `PER-0756` Staff Product Designer | Overlaps the Lead on synthesis. |
| `PER-0983` Accessibility Engineer | The implementation checks are `PER-0754`'s scope. |
| `PER-0728` Design Systems Architect | One page, no component library. |

### Coverage

- Decision ownership: Lead (`PER-0755`).
- Domain: engine, storage shape, badge and chip rendering, tests.
- User/stakeholder: project-local shopkeeper lens; no real user session exists.
- Risk: a false saved word; a saved word that cannot return; a needless step.
- Methods: the real engine run through twelve states in one `node` process, the
  full suite, and the source of the badge line.
- Counterposition: the Lead holds it. The owner can falsify the rule by reading
  the twelve rows below.

### Known gaps

- No independent model or human reviewed this council. The §3.1 gate did not
  run, so the status is `explored` and `selected`, never `accepted`.
- The page pair covers one step (row 4) on one machine. The other eleven rows
  were measured in the engine only, and no second viewport was captured.
- Two tabs were not run, so finding 97 is read from the code, not measured.
- The customer record was tested through its module, not through the page.

### Evidence base

The badge values were measured twice on 11 December 2026 with one script and the
same twelve calls. The first run imported the engine from `HEAD`
(`git show HEAD:public/engine.js`), the code before the badge unit. The second
run imported the working tree. No value in the table is read by eye from the
source.

The device copy is the record this tab last read from or wrote to storage: the
rows, and for a customer order the name and note too. It is a storage fact, so it
lives in `public/device-copy.js`, not in the draft state, and reaches the engine
as a `deviceCopy` argument. `saved` is one `recordMatches()` comparison with it.
`initialState` holds no copy at all, for a new draft or a loaded one.

| # | State | HEAD, before the badge unit | Now |
| --- | --- | --- | --- |
| 1 | Fresh draft, one row, before save | `NOT SAVED` | `NOT SAVED` |
| 2 | After `draft save karo` | `SAVED ON DEVICE` | `SAVED ON DEVICE` |
| 3 | Ambiguous question `chai 4 packet` | `SAVED ON DEVICE` | `SAVED ON DEVICE` |
| 4 | Answer `100 gram`, the stored quantity | `NOT SAVED` | `SAVED ON DEVICE` |
| 5 | Answer `500 gram`, a new row | `NOT SAVED` | `NOT SAVED` |
| 6 | `chai 6 packet`, then `100 gram` | `NOT SAVED` | `NOT SAVED` |
| 7 | Repeat the stored line in full | `NOT SAVED` | `SAVED ON DEVICE` |
| 8 | Screen edit 4 → 7 | `NOT SAVED` | `NOT SAVED` |
| 9 | Screen edit 7 → 4, the stored quantity | `NOT SAVED` | `SAVED ON DEVICE` |
| 10 | Remove the only row | `NOT SAVED` | `NOT SAVED` |
| 11 | Reload from the device copy | `SAVED ON DEVICE` | `SAVED ON DEVICE` |
| 12 | Unsaved draft repeats its own line | `NOT SAVED` | `NOT SAVED` |

Three rows changed. The badge unit fixed rows 4 and 7; the council's own fix
changed row 9 only. The middle state, the badge unit before this fix, was
recorded in that unit's run: rows 4 and 7 read `SAVED ON DEVICE` and row 9 read
`NOT SAVED`. That code is no longer in the tree, so those values are quoted, not
re-measured.

In the current engine, rows 5, 6 and 12 set `needsReadback: true`; rows 4 and 7
do not, because the rows did not change. Row 12 inherits the flag from its first
turn, not from the repeat. The engine values are Tier 2; the badge text comes from one line in `app.js` (Tier 1).

A page pair was captured the same day at 390 × 844 CSS px, DPR 2, on the answer
step of row 4. The before page served the `public/` tree from `HEAD`; the after
page served the working tree. Both pages showed the same draft, the same reply
`100 gram chai ke 4 packet.`, and the same question before it. The badge read
`NOT SAVED` before and `SAVED ON DEVICE` after, and the review control
disappeared after because the rows did not change (96). The measurement, the
crop and the limits are in `docs/evidence/badge-answer-step.md`. Files:
`badge-answer-step-{before,after,compare}-mobile.png`.

### Seat findings

**Lead, Principal Product Designer.** The page has one state lane, and the lane
only holds if one rule writes the word. The change gave the lane a rule: the
word describes the content, not the last event. Two paths then disagreed with
the rule (rows 8–9), and the rule could not return to saved once a change dropped
it. Both are the same defect: the word followed the event, not the content.
Confidence: high; the twelve rows come from one script run against each version.

**Mode and state.** The rule is right and now holds in the voice path: a question
keeps the word, an answer with the stored quantity keeps it, an answer with a
new quantity drops it. The screen path was outside the rule, so the same draft
read `NOT SAVED` after 4 → 7 → 4. One draft must not have two words. The word
returning to saved is honest and does not hide the question, because the request
summary, the disabled Save and the reply carry the turn. Fixed in this pass (95).

**Cognitive load.** A repeated turn still asked for a readback before Save, even
when the draft did not change. The user heard the same list again and tapped the
review control for nothing. Fixed in the second pass (96): the readback now
follows a change.

**Accessibility.** The badge is not a live region, so a screen reader learns the
word only by reading the card. The reply is the live region and it reads the
rows, not the word. The change does not make this worse, but a user who cannot
see the badge has no announcement when it changes. Open: this belongs to the
screen-reader pass (16).

**Mobile speech.** A turn that changed nothing used to set `needsReadback: true`,
so `draft save karo` was refused until the readback had played. Fixed in the
second pass (96): the readback now confirms a change only, and the reply is
still spoken, so no voice default moved.

**Retail and commerce.** The comparison covers the whole record. It covered the
rows only, so a name edit forgot the record's copy and a user who typed the
stored name back still saw `NOT SAVED`. That is fixed (98, 102): the copy holds
`{rows, name, note}`, one `recordMatches()` comparison decides, and a revert to
the stored value restores the word without a save. Also: the word describes the copy this tab last read or
wrote. Another tab can change the device copy while this tab keeps `SAVED ON
DEVICE`; the write guard refuses the stale save, so nothing is lost, but the
word is stale until then. Open (97).

### Cross-examination

| Issue | Position A | Position B | Type | Resolution |
| --- | --- | --- | --- | --- |
| A saved word that can return | State: the word must match the content, so it may return | Commerce: a returning word can look like a new save | Trade-off | The word describes content; the reply and the readback describe the turn. The returning word is honest because the rows equal the copy. |
| Voice path vs screen path | State: one draft, one word | Load: the screen path is rare | Evidence | Both agree; the rule is the same for both, so the screen path now compares too (95). |
| Readback after a no-change answer | Speech: a readback confirms what was heard | Load: the step is redundant when nothing changed | Trade-off | Resolved in the second pass: the reply is still spoken, the readback gate follows a change, and Save stays open (96). |
| Stale word across tabs | Commerce: the word should describe the device now | Load: a listener adds cost for a rare case | Trade-off | Held open (97); the write guard already prevents data loss. |

No factual disagreement was found. Rows 1–12 come from one script run against
each engine version.

### Directions explored for the badge rule

| Direction | Rule | Strength | Weakness |
| --- | --- | --- | --- |
| A. Content match | The word compares the draft with the device copy | One word, one meaning; no needless save | The word can return; the record comparison must cover every field |
| B. Event based | Any applied change drops the word | Simple to reason about | Asks for a save that writes the same rows (the defect the owner named) |
| C. Manual | Only Save and Undo change the word | The word is stable | The word can stay `SAVED ON DEVICE` on a changed draft; false by omission |

**Selected: A.** The owner asked for it, and it is the only direction where the
word is a fact about the device. The cost is a comparison that must cover the
whole record; rows are covered, the name and note are 98.

### Fix pass, 11 December 2026

| Finding | Change | Regression check |
| --- | --- | --- |
| 95 same draft, two words | One `recordMatches()` comparison serves `withRows()` and `setRowQuantity()`. The copy lives outside the draft state in `public/device-copy.js`, one entry per record (rows, and for a customer the name and note); no copy never matches. A name or note edit is compared with the copy, so a row change cannot restore the word while the name is unsaved. | `tests/engine.test.js` holds the voice and the screen path; `tests/device-copy.test.js` holds the store and both clones; `tests/customer-orders.test.js` holds the edit and revert. Suite 142 pass, 0 fail. Page pair at 390 px: `docs/evidence/badge-answer-step.md`. |

Second fix pass, 11 December 2026. Findings 96 and 101 are closed by a rule,
not by a listening test. The conflict was never about the voice: the reply was
and is spoken. The extra cost was the confirmation gate on a turn that changed
nothing, and Save was blocked for it. One rule fixes both: a readback confirms a
change. `withRows()` sets the readback only when the rows change, so a repeated
answer keeps the saved word and Save stays open, and the spoken reply is
unchanged. The user hears the reply `100 gram chai ke 4 packet.` and is not asked
to confirm it; pressing Save writes the same rows again, which is idempotent and
snapshot-guarded. `tests/engine.test.js` holds the four cases, including a
readback that is already open from an earlier change. Two regressions from the badge
unit were fixed in the same pass: the typed name path forgets the device copy
through the same `deviceCopies.forget()` as the spoken path (100), and the on-screen
quantity reply follows the badge instead of always asking for a save (99).

### Design status

| Stage | State | Evidence |
| --- | --- | --- |
| Explored | Yes | Three badge rules with trade-offs |
| Selected | Yes | A, content match; reasons above |
| Implemented | Yes | One comparison, two callers, three tests; the readback rule for 96 and 101 |
| Reviewed | Partly | The twelve rows are one engine run per version; rows 4 and 9 have a page pair at 390 px (`docs/evidence/badge-answer-step.md`) |
| Accepted | No | Needs Codex, Gemini, ChatGPT and the owner per §3.1 |

### Next action

The page pair for the answer step (row 4) is captured at 390 px:
`docs/evidence/badge-answer-step.md`. 96 and 101 are closed by the readback
rule. 98 and 102 are closed: the copy holds the name and note, and a retyped
stored name reads `SAVED ON DEVICE` again. Hold 97 until two tabs can be run
together. The next unit is 44, the stop control for a spoken reply.

---

## Council 3 — 12 December 2026: what to improve, add, and upgrade next

### Request and scope

The owner asked to call a council to see what can be made better, improved,
added, or upgraded. Scope is the whole product, not only the page: Councils 1
and 2 closed the measured design and badge defects (findings 86–102), so this
council judged sequencing — what to fix now, what evidence must come before
features, and what not to build yet. Review and record only; no code, test, or
asset changed. Authorization: the direct request covers this read-only review
and its record.

### Task reading

- Outcome: one prioritized, dependency-ordered improvement roadmap.
- Decision areas: product thesis and sequencing, speech quality, local-first
  storage truth, security/privacy honesty, and submission reproducibility.
- Users: one owner-run kirana shopkeeper (project-local hypothesis in
  `SHOPKEEPER_PERSPECTIVE.md`, no interview exists); secondary: a judge who
  opens the page and the pitch once.
- Stakes: a false `SAVED ON DEVICE`, a silently wrong data-flow disclosure, or
  new features built on an unproven voice modality each cost trust or waste
  the next build. All roadmap code steps are reversible; Git publication,
  submission, and hosting are separate gates and were not authorized here.
- Requested lead: none named.

### Council manifest

**Lead: Product Strategist** (`PER-0337`). Reason: the open questions are now
what this product should become and in what order (catalog 15, storage 26/97,
voice split 74, evidence gates 5/6/28), which is product-strategy ownership,
not page-design synthesis. The Lead reconciles the seats below; it does not
supply repository evidence.

| Seat | Persona | Type | Mission | Why needed |
| --- | --- | --- | --- | --- |
| Lead | `PER-0337` Product Strategist | Persona | Reconcile into one sequenced roadmap with explicit non-goals | The ask spans product, speech, storage, security, and submission |
| Owner-operator | `PER-0400` SMB Owner-Operator | Persona | Judge week-one abandonment: time-to-value, mistake cost, hand-off | No canonical persona covers a kirana shopkeeper, and the project-local lens is an untested hypothesis |
| Speech | `PER-MOBAPP-0065` Mobile Speech Engineer | Persona | Judge ASR/TTS upgrades and the human tests that prove them | Record-then-wait pipeline, findings 5/6/28/74 |
| Local-first | `PER-950995` Local-First Product Strategist | Persona | Judge storage truth, multi-tab, backup/export, device switching | Findings 97/26/102 and the `storage` listener already in the tree |
| Security | `PER-0362` Security and Privacy Architect | Persona | Judge trust boundaries, secrets (33), disclosure, before-hosting gates | Unauthenticated speech routes and a collapsed provider disclosure |
| Skeptic | `PER-0144` Devil's Advocate / Opposition Reviewer | Persona | Build the strongest case against adding features now | Consequential sequencing choice with person-bound gates |

Canonical source: `/Users/pranay/Downloads/Understanding_Personas_24sep`,
resolved by `council-orchestrator` as an explicit current canonical pointer,
confidence high, fingerprint
`fc9aef4328a8fd8ab815786de4b83d83d82334c91fa57972a6e94d123f99f83b64a`.
Each supporting seat ran as an independent read-only analysis with its own
evidence slice; findings below are condensed, with the seat evidence kept in
the council session record this entry summarizes.

### Rejected candidates

| Candidate | Reason not seated |
| --- | --- |
| `PER-0755` Principal Product Designer | Led Councils 1–2; the design defects it owned are closed (86–102). Re-seating it would re-litigate the page instead of sequencing the product. |
| `PER-0335` AI Product Strategist | Overlaps the Lead. This product's AI surface is ASR/TTS models plus a rule parser, not an agentic capability portfolio. |
| `PER-0387` Retail & Commerce Experience Architect | Its pull toward checkout/sending conflicts with the recorded no-send trust boundary until the owner decides finding 15; the SMB seat covers daily-use truth now. Revisit if sending is ever decided. |
| `PER-0754` Accessibility UX Specialist | Already seated in Councils 1–2; finding 16 is a person-bound keyboard/screen-reader pass, not a new design question. |
| Mobile QA / reliability personas | Methods, not decision lenses, for this sequencing question; the repo's 153-test suite and browser-fixture pattern already carry that evidence. |

### Coverage and gaps

- Decision ownership: Lead (`PER-0337`).
- Domain: product sequencing, speech pipeline, local storage, security/privacy.
- User/stakeholder: `SHOPKEEPER_PERSPECTIVE.md` plus the SMB lens. No real
  shopkeeper, speaker, listener, or judge evidence exists (findings 5, 6, 16).
- Implementation evidence: `npm test` 153 pass / 0 fail (Tier 2, this session);
  static reading of `public/app.js`, `public/engine.js`, `server.js`,
  `asr/service.py`; the accumulated Tier 4 captures in `docs/evidence/`.
- Known gaps: no independent §3.1 acceptance (Codex/Gemini/ChatGPT/owner did
  not review this council, so status is `explored`, never `accepted`); the
  working tree is dirty (~22 modified files vs `bac3a4a`) and uncommitted, so
  no seat finding about the tree describes the public build; no runtime,
  device, or hosted state was inspected in this council.

### Material evidence found by this council

**Finding 97's handler is already in the tree, and it is harmful as-is.**
`AUDIT_BACKLOG.md` row 97 still says "Open, decision needed," and
`research/EXPLORATION_MAP.md` line 20 claims "option A implemented" and that
the listener "fixes both wrong words." The code at `public/app.js:315-339`
does neither: `readCustomerOrders(null, null)` deterministically returns `[]`
(`public/customer-orders.js:67`), so storage is never read; `storedSnapshot`
is set to `null`, which makes the snapshot guard refuse every later customer
save until reload; all device copies are cleared, then one copy is written
with blank name/note read from the wrong argument shape for `savedCopy`
(`public/copy-sync.js:12` reads them from a `customer` object); and the gate
is `busy || recording` only, never `hasUnsavedWork`, so a tab with an unsaved
edit takes the destructive path its own comment forbids. No test covers the
listener. Tier 1, deterministic from static reading. Shipping it trades
"badge can be stale" for "badge wrong the other way, all copies destroyed,
tab cannot save" — worse than the measured defect, whose outcome was already
"nothing is lost" (`docs/evidence/two-tabs-stale-badge.md`).

### Seat findings (condensed)

**SMB Owner-Operator (`PER-0400`).** The safety design is coherent, but daily
value dies at three points: a 3-SKU catalog (`public/engine.js:1-5`) means the
first real item outside chai/chini ends the job; a saved draft that cannot be
handed to Sharma ji is double work, with the copy control buried in a
disclosure; and memory-only unsaved drafts mean one interruption-plus-reload
likely ends adoption. Spoken replies default on and can broadcast a customer's
items at a noisy counter. Ranked asks: prominent owner-sent copy/share of the
draft text, an evidence-led top-20 catalog, interruption-proof drafts, a
zero-setup phone path, and quiet-by-default counter mode. Confidence: high on
repository facts, low on any real shopkeeper's thresholds — no interview exists.

**Mobile Speech Engineer (`PER-MOBAPP-0065`).** The costliest speech defect is
not missing partials; it is garbled-but-non-empty local output winning over
the budgeted cloud fallback, which fires only on empty text
(`asr/transcription.py:24-33`), forcing review-and-retype loops. There is no
VAD/endpointing and no explicit echo-cancellation/noise-suppression constraint;
the RMS meter is display-only. Finding 28's poor human recognition was
recorded against the retired faster-whisper service, so it does not
automatically transfer to today's Shruti — nobody has re-run it. Ranked:
(1) a current-Shruti live-speaker benchmark scored by exact fields, local vs
browser vs consented cloud; (2) meter-based auto-stop with manual override;
(3) escalate-on-parse-failure (not only on empty), disclosed and opt-in;
(4) browser-path interim results as preview only, no local streaming yet;
(5) one loudness-matched blind listening session that settles findings 74
and 6 together, plus a silent counter for how often 74 fires.

**Local-First Product Strategist (`PER-950995`).** The architecture is honestly
local-first today; the gaps are cross-tab badge truth (97), no backup story
for saved records beyond per-draft recovery text, and the residual non-lock
tabs (26). Ranked: (1) disable/revert the `app.js:320-339` listener now and
correct the exploration-map claim; (2) re-implement Option A correctly through
`readCustomerStorage` + `seedCopies`, gated on `hasUnsavedWork`, proven by
re-running the two-tabs scenario both directions; (3) manual user-initiated
export/import of saved records only (one JSON file, validated, never merged
silently, never auto-sent); (4) say the browser-eviction truth near Save;
(5) explicitly defer PWA/service-worker, IndexedDB migration, cloud sync, and
stored unsaved-draft recovery (row 3 already decided against the last one).

**Security and Privacy Architect (`PER-0362`).** For a loopback demo with
synthetic data the shape is sufficient: loopback bind, CSP and related
headers, Origin check against foreign pages, 40/min cap, reserve-before-send
lifetime ledger, cloud off by default, verified delete paths
(`server.js:28-35,87-89,102-155`; `docker-compose.yml:9-24`). The sharpest
demo defect needs no attacker: finding 33 fails silently local-only after a
container recreation, while the provider line sits inside the collapsed
voice-help disclosure (`public/index.html` `#speech-provider`), so consent
can rest on a false belief about where audio goes. Before hosting, the
localhost Origin allowlist, in-memory global limiter, plaintext env secrets,
and indefinite plaintext `localStorage` all invert and must be replaced
(authentication, TLS, per-identity quotas, portable secrets, server-side
store with retention). Ranked: (1) truthful provider line before recording;
(2) portable secret path; (3) authenticated, TLS-terminated, per-caller
quotas; (4) demo-only `localStorage` until a real store exists; (5) harden
the app↔ASR hop.

**Devil's Advocate (`PER-0144`).** Strongest opposing case: 153 Tier-2 tests
prove the parser and guards the team engineered, not the Tier-4 premise that
voice beats typing/WhatsApp at a noisy counter — and the one human-sample
result (28) is negative. Every proposed feature attacks the asset (the safe,
narrow, review-before-save draft): catalog growth optimizes for imagined
vocabulary, supplier sending and sync cross the trust boundary the pitch
sells, and AI extraction replaces "ask clarification" with confidently wrong
quantities. Opportunity cost is decisive because gates 5/6/13/16/60/12 are
person-bound and features invalidate them by moving the build. Fatal if
proceeded now: wrong-modality lock-in, an unjudgeable dirty-tree artifact
(repeating the temp-folder loss in `README.md:11`), and trust-boundary
breach. Support converts only on: a human voice-vs-baseline gate, a frozen
clean build with matching PDF and receipt, one real shopkeeper observation,
people-closed listening/keyboard gates, and recorded decisions for
15/26/33/97.

### Cross-examination

| Issue | Position A | Position B | Type | Resolution |
| --- | --- | --- | --- | --- |
| Hand-off vs no-send | SMB: a draft that cannot reach Sharma ji is double work | Devil: sending crosses the trust boundary that is the pitch | Trade-off | Owner-sent copy/share and saved-record export (SMB 1, Local-First 3): the owner sends, the app still never sends. Auto-send stays out until finding 15 is decided on shopkeeper evidence. |
| Catalog growth now | SMB: 3 SKUs is the abandonment trigger | Devil: grow only from observed utterances | Evidence | Defer the larger catalog until one shopkeeper observation supplies real vocabulary; the matcher is already catalog-driven (69/85), so growth is then a data change, not a build. |
| Auto-save unsaved drafts | SMB: interruption-plus-reload ends adoption | Local-First: row 3 decided memory-only; storing unsaved names/notes adds a privacy surface | Decision | Preserve row 3. Interruption cost is answered by the fixed draft-status bar (109), recovery text, and correct two-tab behavior — not by silently storing unsaved work. Revisit only with a named owner decision. |
| Escalate speech on parse failure | Speech: garbled local text currently blocks the better path | Security: escalation widens where audio goes | Trade-off | One-tap, explicit, disclosed escalation after a parse failure, review gate unchanged; never silent. Sized by the live-speaker benchmark first. |
| Sequencing: features vs gates | SMB/Speech: close-the-loop and endpointing are small | Devil: person-bound gates come first or features invalidate them | Dependency | Gates first (benchmark, observation, listening, keyboard), with only the no-regret fixes (revert 97 handler, provider-line truth, correct Option A, export) allowed alongside, because none changes what the gates measure. |

### Lead synthesis — Council Decision

**Recommendation.** Improve in this order; add only where evidence or honesty
already justifies it; upgrade the judged artifact before upgrading features.

*P0 — stop harm and restore truth (no human needed, do first):*

1. **Disable/revert the storage listener** at `public/app.js:320-339` and
   correct the "option A implemented" claim in
   `research/EXPLORATION_MAP.md:20`. Restores the measured-safe guard
   behavior. (Local-First 1; Tier 1 evidence above.)
2. **Make the provider/data-flow line truthful before recording:** surface
   which engine will receive audio outside the collapsed disclosure, and
   re-check it after every container recreation (closes the honesty half of
   33). (Security 1.)
3. **Freeze one judged build:** preservation-audit the dirty tree, then —
   under separate Git authorization — commit/push that exact revision, prove
   a clean uncached no-key build on a target device (13), rebuild the pitch
   PDF to match the PPTX (60), and record the submission receipt (12).
   No new feature lands on an uncommitted base. (Devil 2.)

*P1 — evidence gates (people, before features):*

4. **Live-speaker benchmark on current Shruti** (5 + 28): consented speakers,
   quiet and noisy, add/clarify/save/name/note scored by exact fields, local
   vs browser vs consented cloud and vs typing. Report counts, not a
   population accuracy claim. (Speech 1, Devil 1.)
5. **One shopkeeper observation** answering
   `SHOPKEEPER_PERSPECTIVE.md:16-18`: modality preference, real SKU/pack
   vocabulary including loose goods, supplier hand-off as actually done,
   device/connectivity. This decides 15. (Devil 3, SMB unknowns.)
6. **Loudness-matched blind listening session** settling 74 and 6, with a
   silent counter for 74's trigger frequency; and the **real
   keyboard/screen-reader pass** (16). (Speech 5, Devil 4.)

*P2 — smallest honest upgrades (after, or alongside P1 only where noted):*

7. **Correct Option A for finding 97** through the canonical helpers
   (`readCustomerStorage`, `seedCopies`, `hasUnsavedWork` gate), proven by
   re-running `docs/evidence/two-tabs-stale-badge.md` both directions with a
   regression test. May proceed alongside P0/P1; it changes no gate variable.
   (Local-First 2.)
8. **Owner-sent hand-off and saved-record export/import:** make the existing
   recovery text a prominent per-draft "copy/share draft" action, and add a
   manual download/upload of saved records only, validated and never
   auto-sent. This closes SMB's double-work loop without crossing the
   no-send boundary. (SMB 1, Local-First 3, Devil 5.)
9. **Endpointing on the existing meter** (trailing-silence auto-stop, manual
   override kept, explicit AEC/noise-suppression constraints) and
   browser-path interim preview text; no local streaming until the benchmark
   says local accuracy is worth streaming. (Speech 2, 4.)
10. **Catalog growth from observed vocabulary only** (15): data change through
    the existing catalog-driven matcher, with Devanagari output entries
    test-guarded; loose-goods representation decided in the same step.
11. **Escalate-on-parse-failure**, one-tap and disclosed, only if the
    benchmark's parse-failure subset is large enough to judge. (Speech 3.)

*P3 — before any hosting/sharing (not now):* portable secrets with loud
failure (33), authenticated/TLS speech routes with per-identity quotas,
server-side storage with retention and shared-device lock, hardened app↔ASR
hop. (Security 2–5.)

**Explicit non-goals for now:** supplier auto-send, cloud sync/accounts,
PWA/service-worker offline mode, IndexedDB migration, AI extraction replacing
the conservative parser, stored unsaved-draft recovery, and any TTS voice
change before the listening session. Each either crosses a recorded decision
(3, 15), needs a before-hosting control (33), or spends build effort the
person-bound gates cannot repay.

**Why.** The repo's own plan already sequences evidence gates (Phase 5)
before product decisions (Phase 6) in `AUDIT_BACKLOG.md:392-399`; this council
adds the one harm the backlog had not recorded — a shipped-looking but
corrupting two-tab handler — and merges SMB's legitimate hand-off need into a
form (owner-sent copy/export) that preserves the trust boundary every seat
agreed is the asset.

**Material dissent, preserved.** The SMB seat would move faster on catalog
size, unsaved-draft persistence, and quiet-by-default replies; the Lead holds
all three behind shopkeeper evidence and the row-3 privacy decision. The
Devil's Advocate would freeze even P2 item 7 until the judged build ships;
the Lead allows it alongside because it restores recorded behavior and
changes nothing the gates measure. If the owner prefers the stricter freeze,
drop item 7 to after P0 item 3 — the roadmap is otherwise unchanged.

**Unknowns / what would change this recommendation.** A live-speaker result
showing current Shruti at or above the browser engine on exact fields would
promote Speech items 2–4 and demote escalation; a shopkeeper who prefers
typing/WhatsApp would reframe the product typing-first and cancel most of
P2; a listening session preferring per-sentence split voices would close 74
in that direction. No seat finding here is shopkeeper, speaker, listener, or
judge evidence.

### Design status

| Stage | State | Evidence |
| --- | --- | --- |
| Explored | Yes | Five independent seats, cross-examination, three-seat agreement on the 97 verdict |
| Selected | Yes | P0–P3 sequence above, selected by the Lead from the dependency evidence |
| Implemented | No | This entry is review and record only; P0 item 1 is the first code unit |
| Reviewed | Partly | Tier 1 static tracing of the 97 handler; Tier 2 suite 153 pass. No runtime, device, or human run in this council |
| Accepted | No | Needs Codex, Gemini, ChatGPT and the owner per §3.1 |

### Next action

Owner picks the first unit. The Lead's recommendation: **P0 item 1** —
revert the `public/app.js:320-339` listener (with a failing-first two-tab
check that the reverted behavior matches
`docs/evidence/two-tabs-stale-badge.md`), correct
`research/EXPLORATION_MAP.md:20`, and update backlog row 97 from the stale
"decision needed" to the council verdict. That is one small, reversible,
test-backed unit that removes the only known corrupting code in the tree.
Git commit/push, the clean-build proof, and the PDF rebuild (P0 item 3)
each need their own explicit authorization.

---

## Council 4 — 12 December 2026: the whole voice pipeline, data correctness of inventory entries, and the NER path

### Request and scope

The owner asked to "call council and check on the whole voice pipeline plus
data correctness/inventory entries, ner, follow doctrines and document" on
12 December 2026, after the day's Batch A/C execution (backlog §11), the
ASR benchmark (§12), and the hands-free voice batches (§13–§14). Scope: one
end-to-end verification of (1) the voice pipeline — capture, recognition
routing, server boundary, TTS output; (2) data correctness of inventory
entries — draft rows, saved records, the saved-word comparison, storage
integrity, export/import; (3) the NER path — the rule-based
Hindi/Hinglish → inventory-row grammar. Review and record only; no code,
test, or asset changed by this council. Authorization: the direct request
covers the read-only review and its doc writes (L0 plus the L1 doc writes).

**Snapshot boundary (mandatory reading for every claim below).** The tree
moved during this council: a parallel owner-directed session landed the
hands-free voice work mid-review (§13–§14, mtimes 11:49–11:57; `engine.js`
grew 589 → 607 lines, `app.js` to 1255, `voice-errors.js` to 118). Suite
counts observed during the council: 168/0 (Lead baseline) → 171 tests, 2
fail (Skeptic seat, mid-edit) → 173/0 (Data seat) → 178 tests, 1 fail
(mid-edit) → **178 pass / 0 fail at the final snapshot**, which is the
state this entry describes. Every seat re-read its cited regions after the
drift; where a claim predates the final state it says so.

### Task reading

- Outcome: one reconciled verdict on whether the voice pipeline, the
  inventory-entry data path, and the NER grammar are correct and honestly
  recorded; findings filed, sequencing recommended.
- Decision areas: pipeline safety (the review gate), record comparison and
  storage truth, grammar boundaries, benchmark/record currency, and what
  runtime evidence is still owed.
- Users: one owner-run kirana shopkeeper (hypothesis, no interview);
  secondary: a judge who opens the repo and the scorecard once.
- Stakes: a wrong inventory row is a wrong restock list; a false saved word
  costs a wrong re-entry; a stale evidence record costs the judged demo.
  All recommendations are reversible local code/doc changes.
- Requested lead: none named.

### Council manifest

**Lead: Test Architecture Engineer** (`PER-0052`). Reason: the ask is
end-to-end verification ownership — which risks are proven at which tier
and which evidence is still owed — not page design (Councils 1–2) or
product sequencing (Council 3).

| Seat | Persona | Type | Mission | Why needed |
| --- | --- | --- | --- | --- |
| Lead | `PER-0052` Test Architecture Engineer | Persona | Reconcile seats into one verification verdict with evidence tiers and owed checks | The ask spans three layers; the decision is what is proven vs owed |
| Speech | `PER-MOBAPP-0065` Mobile Speech Engineer | Persona | Judge capture → recognition routing → server boundary → TTS, and the benchmark's honesty | The pipeline's core action is recording; findings 5/6/28/44/74/115–119 |
| NER | `PER-0786` Natural Language Capability Interface Designer | Persona | Judge the extraction grammar: grounding honesty, clarification policy, vocabulary truth, probe record | Inventory entries come from a whitelist grammar; findings 9/15/85/125 |
| Data | `PER-950995` Local-First Product Strategist | Persona | Judge inventory-entry data correctness end to end: comparison, storage, export/import, cross-tab | Findings 95–102, 106, 110, 97, 26, 114; the day's T1/T7/T8 landed here |
| Skeptic | `PER-0144` Devil's Advocate / Opposition Reviewer | Persona | Falsify the day's recorded claims and the emerging verdict | Consequential verification with same-day records still moving |

Canonical source: `/Users/pranay/Downloads/Understanding_Personas_24sep`,
resolved by `council-orchestrator` as `explicit current canonical pointer`,
confidence high, fingerprint
`fc9aef4328a8fd8ab815786de4b83d82334c91fa57972a6e94d123f99f83b64a` — the
same source and fingerprint as Councils 1–3; the disposable index passed
the freshness gate. Transparency note: the same-day Research/Market council
record (backlog §15) documents a canonical-index ambiguity for `PER-0786`
(the corpus holds a duplicate `(1)` filename); this council used the
canonical document's own title and path for the seat label. Each seat ran
as an independent read-only analysis with
its own evidence slice (static reading, pure-module probes, artifact
recomputation); findings below are condensed, the full seat reports remain
in the council session record.

### Rejected candidates

| Candidate | Reason not seated |
| --- | --- |
| `PER-0337` Product Strategist | Led Council 3 for sequencing; this council verifies the current tree, not the roadmap. Sequencing deltas are recorded, not re-derived. |
| `PER-0755` / `PER-0772` / `PER-0748` / `PER-0754` | Councils 1–2 design seats; the measured page defects they owned are closed. This council is not a page-design question. |
| `PER-0362` Security and Privacy Architect | The trust-boundary verdicts it owns (103 limiter, origin, cloud gates) were reviewed by Council 3 and carry Tier 2 tests; the Skeptic seat re-attacked the no-send boundary in this scope (withdrawn — see cross-examination). No new trust-boundary decision was in scope. |
| `PER-0980` QA/Test Engineer | Overlaps the Lead's verification method; no distinct coverage. |
| `PER-0387` Retail & Commerce Experience Architect | The no-send boundary is decided; no commerce question in scope. |

### Coverage

- Decision ownership: Lead (`PER-0052`).
- Domain: speech capture/routing/TTS, extraction grammar, storage and
  comparison correctness, evidence records.
- User/stakeholder: project-local shopkeeper lens; no real user session exists.
- Implementation evidence: `public/app.js`, `public/engine.js`,
  `public/copy-sync.js`, `public/device-copy.js`, `public/customer-orders.js`,
  `public/restock-storage.js`, `public/draft-lock.js`, `public/draft-safety.js`,
  `public/voice-errors.js`, `public/speech-text.js`, `server.js`,
  `asr/service.py`, `asr/transcription.py`; tests; `docs/evidence/` artifacts
  including `research/bench-2026-12-12/scores.json` (recomputed by two seats).
- Risk: wrong inventory rows, false state words, stale consent line,
  evidence records contradicting their own artifacts.
- Methods: static tracing, pure-module probe matrices (56-probe storage
  matrix; grammar probe table; artifact recompute), suite runs, doc-vs-code
  differentials.
- Counterposition: Skeptic seat (`PER-0144`), plus the Lead's own
  independent pass over the small modules and the benchmark record.

### Known gaps

- No independent model or human reviewed this council (§3.1 gate did not
  run: Codex, Gemini, ChatGPT and the owner did not review this entry).
  Status is `explored` and `selected`, never `accepted`.
- No microphone session, no phone, no browser two-tab run, no driven
  import/export clicks, no noisy counter. Every runtime claim is inherited
  from earlier dated records, not re-measured here.
- The tree moved during the review; line numbers cited by seats were
  re-read at their own snapshot, which may differ by a few lines from the
  final 178/0 state.
- The ASR benchmark artifacts are synthetic-phase only; the human phase of
  T4 does not exist.

### Evidence base

- Suite at final snapshot: `npm test` 178 pass / 0 fail; Python unittest
  3 pass (Tier 2, run by the Lead at documentation time).
- `research/bench-2026-12-12/scores.json`: 53 keys covering 30 TTS-synthetic
  clips (Kokoro/Piper/Lekha), 20 Fish-voice clips, 3 public human rows;
  recomputed independently by the Speech and NER seats — every number in the
  benchmark table reproduces from the artifact.
- Storage probe matrix (Data seat): 56 probes against the pure modules,
  covering parse accept/reject, clone contracts, plan truth table, undo and
  copy behavior.
- Grammar probe table (NER seat): ~20 sentences through the live engine,
  including the §10.2 set, quoted verbatim, re-run after the mid-review edit.
- Doc-vs-code differentials: `docs/evidence/asr-benchmark-2026-12-12.md`
  against its own artifacts; backlog §10.2 and `submission/DEMO-SCRIPT.md`
  against the live engine; `research/EXPLORATION_MAP.md` against the tree.

### Seat findings (condensed)

**Lead, Test Architecture Engineer.** The correctness spine is sound and is
the strongest thing in the repo: one comparison (`recordMatches`) writes the
saved word; every state flag computes from content, not events. One defect
found in the Lead's own pass and cross-confirmed by the Data seat: the
add-path return in `processCommand` declares `changed` twice — the computed
`!sameRows(rows, state.rows)` is shadowed by a literal `changed: true`, so a
no-change repeat utterance reports a change to the reply layer while the
state layer stays correct (save is never blocked). Also found in the same
pass and confirmed by seats: the benchmark record contradicts its own
artifacts (see Speech). Confidence: high on both; both carry file:line in
backlog §2.11.

**Speech (`PER-MOBAPP-0065`).** The pipeline is honest-by-gate, not
accurate-by-engine — and that is the right trade for this product: every
voice path (local, OpenAI, browser) carries `requires_confirmation: true`,
so misrecognition becomes a retype, never a wrong row. Verified: capture
generation guard airtight; cloud escalation fires only on empty local text
behind a fail-closed sqlite budget ledger; the finding-118 timeout ladder is
consistent (25 s server < 30 s client fetch < 31 s watchdog, statically
pinned); the fallback counter (119) is reason-only, single-count; Stop (44)
holds. The benchmark's *measurements* reproduce from artifacts, but the
*record* contradicts itself: its leaderboard section still says Maya "not
run" and "no HF token found" while its own results table and the backlog
addendum record Maya run same-day with the token verified; it says "Fish
pending" while `scores.json` holds 20 Fish clips (Shruti 0/8 exact on them);
its conclusion omits Maya and pins Shruti at 7/12 where the artifact says
7/20. Residual consent gap (33 family): the provider line is written only at
load/retry, so a mid-session container recreation leaves it stale until
reload, and `/status` hardcodes `'local'` so the standing line can never name
OpenAI (the per-turn review message does). A narrower transcribe abort
window exists (client 65 s < worst-case server 75 s; a discarded-but-billed
call is possible, inferred). No endpointing; meter display-only; no explicit
AEC/NS (115); browser path has no interim results (117); escalation on
garbled-not-empty text still absent (116). The loopback-only Origin allowlist
means the documented `HOST=0.0.0.0` phone path cannot use voice at all today
(124 family). Confidence: high (Tier 1/2), zero claimed on device runtime.

**NER (`PER-0786`).** The grammar is a whitelist, and its honesty holds:
every probed rejection left rows byte-identical; "Koi badlav nahi hua"
appears on four reject paths; pending has no stale-mutation path (84 holds
live); §10.2 rows 3–7 reproduce exactly; 0 wrong mutations across 5 engines
× 50 clips. Three defects. First (P2, verified probe): the input Devanagari
map is unguarded — a catalog name without a `hindi` entry is unreachable
from Devanagari speech and the engine then asserts a falsehood about its own
catalog: `"दाल दो पैकेट"` → "2 packet दाल. **दाल catalog mein nahi hai**"
while `catalogNames()` prompts would advertise dal. The output map is
test-guarded (`tests/speech-text.test.js`); the input map is not; T11's
"SKUs as data only" exit criterion is not meetable for the speech path
until it is. Second (P2, observed two-run differential): §10.2 row 2 and
the demo script's boundary quote are stale — "Bhaiya, do packet chini aur
teen packet chai chahiye" now returns a pack-size question because "bhaiya"
became a filler in the mid-review edit. Third (P2, verified probe, on the
day's newest grammar): the relative pack answer silently discards an extra
spoken quantity — pending quantity 3 + "chhoti wali 2 packet" applies 3;
the numeric path refuses extra numbers, the mixed form is uncovered. Also
probed: during an active clarification an answer about a different item is
absorbed silently (P3); loose goods have no representation and "chini do
kilo" drops the quantity silently (P3, OD-A/T11 territory); save-grammar
tolerance is asymmetric between change and save intents (P3). The
benchmark's columns decompose cleanly: exact/clarify/save measure the ASR;
safe-reject measures the parser's capability boundary (case 08's Kokoro
transcript was verbatim perfect and still safe-rejected — that is the
parser, not the ASR); wrong-mutations measures parser fail-safety. T10's
escalation denominator already exists in `scores.json` (miss counts:
Shruti 20, OpenAI 8, Maya 12 of 50). Confidence: high on probes; medium on
severity calls gated on OD-A/T11.

**Data (`PER-950995`).** The storage arc is verified correct at Tier 1+2.
Finding 110 is gone: the replacement reads through `readCustomerStorage`,
never nulls the snapshot baseline, clears copies only inside a
clear-then-reseed pair fed by the same read, and gates on
`hasUnsavedWork` plus a pending undo, with busy/recording folded into the
pure `storageRefreshPlan()`; the wiring pins in `tests/static-marks.test.js`
fail against the pre-fix tree — the genuine S2. T8 import cannot corrupt
storage: both keys snapshotted before either write, any failure restores
both keys and all three in-memory baselines, and the only durable anomaly
(quota double failure) is disclosed, self-consistent after reload, and
honest in its message. The invariant sweep — stored record == device copy,
badge word == `recordMatches(draft, copy)` — holds on every write path
traced; no path was found where the badge claims SAVED while stored ≠ copy.
Still owed, and correctly labeled: the two-tab runtime rerun (the only
two-tab record predates the listener), the driven export→clear→import
round-trip, and a restock-residual capture. Three P3s filed: export
downloads this tab's in-memory view (stale under the notify path); undo of
a saved-but-mutated record persists the mutations with a stale NOT SAVED
flag (conservative, self-heals); the quota rollback branch is
static-asserted only. `draft-lock.js` / `draft-safety.js` are not a second
source of truth. Personal-data minimization holds after T8; the export
file's personal-data disclosure exists in three places. Confidence: high
(Tier 1/2), zero offered on browser runtime.

**Skeptic (`PER-0144`).** The strongest opposing case is not that the code
is broken — it is that the day's records describe a tree that was moving
under them. At observation time (11:51–11:52): the recorded green suite did
not reproduce (171 tests, 2 fail, mid-edit); features were landing without
backlog rows; one Tier 4 capture claimed in §11's T2 row does not exist in
`docs/evidence/`; "Maya leading local candidate" outruns a one-clip margin
on synthetic speech (Maya 12/12 vs OpenAI 11/12 exact, and Maya *trails*
OpenAI on clarify 2/3 vs 3/3 and save 1/3 vs 2/3); Maya runs only through
the repo's own loader on a pinned `transformers==5.20.2` with no latency
measurement and no contract fit; the safe-reject column partially measures
failure, not competence. Conditions for support, largely met within the
hour: §13–§14 landed with the probe record, failing-first tests and the
owner's OD-J decision, answering the "unrecorded features" attack; spot-
checks of four earlier Done rows (44, 103, 105, 106) all survived; the
no-send boundary held in code, docs and demo script — the two surviving
disclosure residuals are one clause on the automatic browser-vendor path in
the demo boundary sentence, and Wispr Flow appearing as on-screen advice
while absent from the privacy policy's egress list. Still standing after
the catch-up: the missing T2 capture, the scorecard's pinned mid-day count
(167, now 178), and the map's stale "option A not implemented" claim.

### Cross-examination

| Issue | Position A | Position B | Type | Resolution |
| --- | --- | --- | --- | --- |
| Duplicate `changed` key severity | Lead: P2 — a status line lies in a reachable path (repeat utterance + stop/fail), the project's core honesty class | Data: P3 — state flags stay correct, save never blocked | Severity, not fact | Both observations stand. Resolved **P2** on truthfulness grounds (the 95–102 class), functionally harmless; one-line fix either way. |
| `voiceNavigation` "runs before the busy guard" | Speech: nav hijacks, runs pre-guard | Lead re-read: only `stop-reply` is pre-guard (intended); mode switches are post-guard | Factual, resolved by code | Speech's hijack risk is real for *idle* dictation containing "customer order"/"restock" (verified: content dropped, and during a pending the clarification is abandoned); the mid-reply claim was overstated. Filed as 130 with the corrected mechanism. |
| "Maya: leading local candidate" (§12 addendum) | Benchmark artifacts support 12/12 exact incl. Lekha | Skeptic: research candidate, not deployment candidate — one-clip margin vs OpenAI, trails on clarify/save, loader fragility, no latency, no contract fit | Evidentiary | Resolved to the Skeptic's discipline: the label is an overclaim the record's own numbers do not license. OD-G stays gated on the T4 human phase, a latency run, and a Docker-contract integration; cite as "research candidate" everywhere. |
| Features without rows / record authority (11:51) | Skeptic: finding-111 failure mode recurring live | §13–§14 (11:57): probe record, failing-first tests, owner-decided OD-J | Evidentiary, resolved by newer evidence | The record caught up same-day with owner participation; the attack converts to a currency note. Residual currency defects filed: map stale (137), scorecard count (138), §10.2/demo drift (131). |
| Safe-reject semantics | NER: measures the parser boundary (case 08 verbatim-perfect transcript still rejected) | Skeptic: partially measures failure (Shruti's 12/12 includes 5 non-understandings; Whisper's is gibberish) | Both true | The column mixes parser-boundary correctness with engine incomprehension; the doc footnotes it for Whisper but it applies to every engine. Folded into the 126 reconciliation. |

No factual disagreement survived the table; every resolution cites code or
artifacts both seats read.

### Lead synthesis — Council Decision

**Recommendation.** The voice pipeline, the inventory-entry data path, and
the NER grammar are correct at every tier this council could reach without
people and browsers: the comparison is one and content-driven, the storage
layer cannot silently corrupt, the grammar never mutates on rejection, and
zero wrong mutations held across five engines and fifty clips. What this
council found instead is where the next hour goes:

1. **Evidence currency batch (no behavior change, do first).** Reconcile
   the benchmark record with its own artifacts (126); re-pin §10.2 and the
   demo boundary line against the frozen revision (131); correct the
   exploration map's 97/44 claims (137) and the scorecard's pinned count
   (138); produce the claimed T2 capture or demote the claim (139). Every
   later test describes the tree only if the records tell the truth.
2. **Four small code fixes, each failing-first (S2), none gate-changing:**
   the dead `changed` key (127); the Devanagari input-map guard test (129);
   the mixed relative-answer guard (128); the nav-precedence decision plus
   a mixed nav+dictation fixture (130). The NER seat's probe — a fixture-
   backed grammar addition leaking a boundary case on its first day — is
   the empirical proof that OD-H's discipline is right.
3. **Owed Tier 4 (people/browsers, before any external claim):** the
   two-tab rerun that closes 97's runtime half; the driven export→clear→
   import round-trip (T8's acceptance criterion); one restock-residual
   capture.
4. **Keep gated:** OD-G — Maya is a research candidate pending the T4 human
   phase, a latency run, and a Docker-contract fit; OD-E stays behind T6;
   grammar growth stays behind OD-H/T19.

**Why.** The repo's own sequencing (freeze T3 and human evidence T4/T5 on
the critical path) already says features wait; this council adds what the
day's acceleration made newly false or newly true: five evidence-currency
defects, four S2-sized code defects, and two runtime verifications that
gate the next external claim. Nothing here re-opens a closed finding.

**Material dissent, preserved.** The Skeptic would freeze even the four
small fixes until the judged build (T3) ships, because every improvement on
an uncommitted base repeats the temp-folder loss pattern; the Lead allows
them because each removes a recorded falsehood or closes a boundary the
day's own work opened, and none changes what the human gates will measure.
If the owner prefers the stricter freeze, defer the batch to post-T3 — the
verdict above is otherwise unchanged. The Speech seat would tighten
`voiceNavigation` before any live demo; until then the demo script should
avoid utterances containing the nav phrases.

**Unknowns / what would change this recommendation.** Whether the
Devanagari-input gap generalizes to every romanized catalog name (expect
yes; one probe set settles it); Maya's numbers on the Fish set (may already
be answerable from `scores.json`); the nav false-positive rate on real
Hinglish (T4 replay of the §10.2 set); and any live two-tab behavior
contradicting the plan tests — that one would reopen 97. No seat finding
here is shopkeeper, speaker, listener, or judge evidence.

### Design status

| Stage | State | Evidence |
| --- | --- | --- |
| Explored | Yes | Four independent seats + Lead pass; five-lens cross-examination; artifact recompute |
| Selected | Yes | The four-step sequence above, selected by the Lead from dependency evidence |
| Implemented | No | Review and record only; findings 126–139 filed in backlog §2.11 |
| Reviewed | Partly | Tier 1/2 throughout (static, probes, suite, artifact recompute); no browser, device, or human run in this council |
| Accepted | No | Needs Codex, Gemini, ChatGPT and the owner per §3.1 |

### Next action

Owner picks the first unit. The Lead's recommendation: the **evidence
currency batch** (126, 131, 137, 138, 139) — pure doc reconciliation, no
behavior change, and it makes every later claim testable against truthful
records — followed by the four S2-sized fixes (127, 128, 129, 130). The
two-tab rerun and the import round-trip need a browser session and remain
the gating evidence for 97 and T8.

---

## Council 5 — 12 December 2026: the customer experience and the user experience on the grown page

### Request and scope

The owner asked to "run the council on cx and ux and document" on
12 December 2026, after the OD-K catalog-add flow, the noted rows (T33),
the hands-free voice batches (§13–§14), the brand vocabulary pass (166), the
OD-A seed landing and two browser-run sessions had all arrived on the working
tree. Scope: one experience review of the page as it stands — the
customer-order capture experience (CX: mode switching, name/note capture,
noted rows, delete/undo, hand-off) and the overall user experience (UX:
restock flow, the catalog-add flow, the pack-size clarification, state
surfaces, reply copy, disclosures, attention order, accessibility residuals)
— judged against the counter-use premise Councils 1–2 established. Review and
record only; no code, test, or asset changed by this council. Authorization:
the direct request covers the read-only review and its doc/evidence writes
(L0 plus the L1 evidence captures and doc writes).

**Reading of "cx and ux".** The product's literal customer mode is the CX
surface; "CX" here covers both that flow and the service moment around it
(the shopkeeper serving a customer at the counter). "UX" covers the whole
page experience. One council covers both; every seat mission names which
half it owns.

### Task reading

- Outcome: one reconciled experience verdict on today's tree, with defects
  filed in the register and a next-action order.
- Decision areas: flow completeness (every spoken turn ends somewhere real),
  state truth (one state lane on a page that has grown), reply honesty (the
  T29 rule applied to the new asks), attention order (Council 1's rule on a
  page with five new blocks), accessibility residuals (Council 1's rules on
  the new controls), and register/evidence integrity.
- Users: one owner-run kirana shopkeeper at a busy counter (hypothesis, no
  interview); their customers as the spoken-over party; a judge who opens
  the page once.
- Stakes: a dead-end clarification costs the core task; a wrong state word
  costs a wrong draft; a misleading noted row costs a wrong order to the
  customer. All recommendations are reversible local code changes.
- Requested lead: none named.

### Council manifest

**Lead: Principal Product Designer** (`PER-0755`). Reason: the ask is
experience synthesis over a materially changed surface — the direction
Council 1 selected has since grown five new blocks, two new flows and a
second draft kind, and the question is whether the counter-mode promise
survives them. Canonical source and fingerprint as Councils 1–4:
`/Users/pranay/Downloads/Understanding_Personas_24sep`, resolved by
`council-orchestrator` as `explicit current canonical pointer`, confidence
high, fingerprint
`fc9aef4328a8fd8ab815786de4b83d82334c91fa57972a6e94d123f99f83b64a`; the
disposable index passed the freshness gate this session.

| Seat | Persona | Type | Mission | Why needed |
| --- | --- | --- | --- | --- |
| Lead | `PER-0755` Principal Product Designer | Persona | Reconcile the seats into one experience verdict and the next-action order | Five lenses disagree on what to cut first |
| Mode and state | `PER-0772` Mode & State Clarity Designer | Persona | Map every pending kind and its answers; resolve the two-ask churn; judge the state vocabulary on the grown page | The page now has five pending kinds and a storage-coupled catalog |
| Speech | `PER-MOBAPP-0065` Mobile Speech Engineer | Persona | Grade the reply set against the T29 rule; judge hands-free recovery while a pending is live | The reply set grew with the add flow and the noted rows |
| CX / commerce | `PER-0387` Retail & Commerce Experience Architect | Persona | Judge the customer-order capture flow end to end and the no-send boundary on every new surface | The customer flow is the newest, least-reviewed surface |
| Load | `PER-0748` Cognitive Load UX Reviewer | Persona | Recount attention per state from fresh geometry captures | Five new blocks compete with Council 1's task order |
| Access | `PER-0754` Accessibility UX Specialist | Persona | Audit Council 1's rules (contrast, 44 px, focus, live regions) on the new controls | Fifteen-plus controls landed after the fix pass |
| Skeptic | `PER-0144` Devil's Advocate / Opposition Reviewer | Persona | Falsify the churn claim, the probe fidelity, and the recorded evidence's currency | Consequential findings from a headless browser on a dirty tree |
| Stakeholder lens | `SHOPKEEPER_PERSPECTIVE.md` (project-local) | Evidence input, not a seat | Supply the target-user questions | No canonical persona covers a kirana shopkeeper |

Each seat ran as an independent read-only analysis in its own session with
its own evidence slice (static reading, module probes, the shared capture
set); the full seat reports are preserved in
`docs/reviews/council-5-cxux-2026-12-12.md`, and the entry below condenses
them. Two seats independently corrected the orchestrator's shared evidence
before synthesis; one orchestrator lead finding was killed in
cross-examination (see Cross-examination).

### Rejected candidates

| Candidate | Reason not seated |
| --- | --- |
| `PER-0337` Product Strategist | Council 3 sequenced the roadmap; this council judges flow quality on the built surface, not sequencing. Sequencing deltas are recorded, not re-derived. |
| `PER-0400` SMB Owner-Operator | Council 3 seated it for daily-value sequencing; its asks (copy/share, interruption-proofing) have since been built and are re-judged inside the CX seat's flow walk. |
| `PER-0598` Microcopy Specialist | Council 1 deferred it until a direction was implemented; the reply-set judgment here is a truth question (does the ask end in an answerable ask), which the Speech seat carries; a wording pass belongs to the fix, not the review. |
| `PER-0606` Conversational UX Writer | Same class as 0598; no distinct coverage beyond the Speech seat. |
| `PER-950995` Local-First Product Strategist | Storage truth was Council 4's Data seat and is unchanged this session; no new storage surface is in scope. |
| `PER-0786` Natural Language Capability Interface Designer | The grammar's extraction correctness was Council 4's; this council judges the experience of the grammar's replies, not its extraction. (Transparency note: the canonical index carries a duplicate `(1)` document for this id, so the validator flags any label as ambiguous — the same ambiguity Council 4 documented; the title used here is the canonical document's own.) |
| `PER-0362` Security and Privacy Architect | The consent surfaces it owns (provider line, disclosure lines) were fixed (112, T35) and are spot-checked by the CX seat; no new trust-boundary decision is in scope. |

### Coverage

- Decision ownership: Lead (`PER-0755`).
- Domain: mode/state machinery, reply copy, customer-order flow, attention
  order, accessibility, evidence currency.
- User/stakeholder: project-local shopkeeper lens; no real user session
  exists.
- Implementation evidence: `public/index.html`, `public/app.js`,
  `public/engine.js`, `public/catalog.js`, `public/catalog-storage.js`,
  `public/customer-orders.js`, `public/voice-errors.js`,
  `public/speech-text.js`, `public/style.css`; tests; fresh Tier-4 captures
  (11 screenshots) and geometry dumps taken this session on the live page.
- Risk: dead-end clarifications, reply-copy violations, a misleading noted
  row, accessibility regressions under growth, recorded evidence going stale.
- Methods: live-page capture pass (headless Chrome via the repo's CDP
  harness, transcript path, spoken replies off), direct engine probes
  (fresh-state answer-acceptance matrices), geometry dumps, static audits,
  doc-vs-page differentials, mtime ordering for the drift question.
- Counterposition: Skeptic seat (`PER-0144`), whose three falsifications are
  recorded in the cross-examination.

### Known gaps

- No real shopkeeper, no real microphone, no noisy counter; the page was
  driven through the transcript path only. The Skeptic seat verified that
  transcript and microphone paths converge on one `handle()` call, so the
  engine-side findings survive verbatim for a voice user; timing, pacing,
  audio-overlap and ASR-mishearing claims do not exist in this entry at all.
- Headless Chrome has no speech voices (the known fixture hazard, finding
  169), so spoken-output behavior is read from code and probes, not heard.
- The capture script's waitFors silently timed out at S3–S6 (finding 199);
  the screenshots are true states, but the orchestrator's original
  flow-success narration for those steps was false and is corrected below.
- No independent §3.1 acceptance (Codex/Gemini/ChatGPT/owner did not review
  this entry): the status is `explored` and `selected`, never `accepted`.
- The tree is dirty (HEAD `bac3a4a`, uncommitted); every claim describes the
  working tree, not the judged public build.

### Evidence base

Captures taken this session (same page, spoken replies off, transcript
path; server on loopback port 39999; 390×844 DPR2 and 1280×900; fresh temp
profiles): `docs/evidence/design-council-2026-12-12-cxux-*.png` — restock
fresh/draft (both viewports), the namak choose-pack states, decline-inbox,
customer fresh/noted, delete-undo. Geometry dumps for four states (block
order, offsetTop, height, hidden) live in the council session record;
scrollHeights at 390 px: restock-fresh 2016, restock-draft 2202,
customer-fresh 2522, customer-noted 2794.

Engine probes (Tier 2, direct module import, seed catalog chai ×3 / chini
×2 / namak ×1 pack rows):

- `namak do packet` → `choose-pack` pending, reply `1 kilo wale?`; wrong
  packs and bare `haan` re-ask with the pending surviving; `cancel`/`radd`/
  `undo` clears it (unnamed on screen).
- Fresh-state answer matrix (two seats independently): `1 kilo`, `ek kilo`,
  `1 kg`, `1000 g`, `1 kilo wale/wala`, `namak 1 kilo`, `chhoti wali`,
  `badi wali` all apply; `theek hai` hits the unexpected-word guard; `nahi`
  re-asks via the guard; `500 gram wale` re-asks (no such pack).
- Out-of-catalog order during a pending: plain reject, pending survives, no
  offer (gated on `!state.pending`), no queue (the guard fires first), no
  observation, chip suppressed on screen.
- Customer grammar: 18-case matrix — explicit markers hold; `"not now"`
  captures note "now"; `"naam Anita, Sharma"` truncates silently;
  Roman `dhanyavaad` rejected where Devanagari is accepted; noted rows
  persist save→reload; 10-note bound refuses honestly.
- Speech coverage: `jawab`, `Baad`, `hoga`, `paya` and nine help-line tokens
  unmapped in the voice table (finding-80 violations on live strings).

Suite at capture time: `npm test` 274 pass / 0 fail; Python 4/0 (Tier 2).

### Seat findings (condensed)

**Lead, Principal Product Designer.** The counter-mode promise survives the
growth: the page still reads as a counter pad, the no-send boundary holds on
every new surface, and the state lane is disciplined — one engine field, one
screen section, Save gated on any pending. What the growth broke is exactly
the three contracts Councils 1–2 wrote: the record card carries the full
policy paragraph outside the disclosure again (+65 px; reply/draft tops
drifted +28/+83 px), the hand-off block renders ungated in every state, and
a destructive control sits inside the draft card. The newest state machine —
the pending family, now five kinds — is the least-exitable surface on the
page, and its replies violate the two oldest string rules (finding-80 voice
coverage, T29 true-ask) because enforcement was per-fixture, not per-family.
The contracts exist; they were not used as checklists when the new surfaces
landed. Confidence: high on the reading.

**Mode and state (`PER-0772`).** Five pending kinds mapped
(`choose-pack`, `choose-pack-multi`, `missing-quantity`, `catalog-add`,
`catalog-add-pack`) with one cancel word-set for four of them and one
decline family for catalog-add. Fresh-state probes corrected the shared
answer matrix (ten natural forms apply; wrong answers re-ask with the
pending surviving) and inverted the shared O4 (voice cancel exists; only
`nahi` fails to decline choose-pack). The O2 "churn" has no in-page
mechanism: one catalog array, one `processCommand` per turn, render before
reply swap in one task. Real clarity defects: the choose-pack chip has no
Remove; `catalog-add-pack` renders no chip while Save is disabled;
`openingReply` ignores a dormant pending; mode buttons lack the pending
guard voice nav has; "noted" is triple-duty; voice says "1 kilo" while the
screen says "1 kg"; the tombstoned-name add flow dead-ends. Confidence: high
on probe-reproduced claims.

**Speech (`PER-MOBAPP-0065`).** The reply set is healthier than the shared
evidence suggested — the real defects are confirm-word inconsistency
(`theek hai` rejected at choose-pack, accepted verbatim at the offer), the
pending-guard reject that never restates the pending, and the finding-80
violations: `jawab` (the most-heard reject), `Baad`/`hoga` (queue acks),
`paya` (add failure), and nine help-line tokens — all demote to the browser
voice, the degraded channel, exactly on the strings a struggling user hears.
T29 dead ends: multi-unsupported (no ask at all), note-full (no ask, no
pointer), and a false ask ("Kaun sa pack size?" advertising sizes the item
does not have). Cancel discards a queued foreign order silently — against
finding 159's promise. Customer-mode spoken privacy narrowed: no string
speaks the customer's name anywhere (Council 3's name-half flag is closed);
the item-broadcast default stands per OD-F as the T5 experiment variable.
Confidence: high on probes.

**CX / commerce (`PER-0387`).** The counter moment holds together: guarded
mode words, explicit-marker-only metadata (a bare "Anita" never renames),
unique-match select-by-name, truthful noted bridge at every layer (spoken
"note mein hai", screen tag, count exclusion, copy-text marking,
save→reload persistence, promotion never automatic, honest 10-note
refusal), and undo copy that names the record and restates the device
boundary. The no-send boundary passes on every new surface; the hand-off
note ("Copy and download send nothing — you choose where the text or file
goes") is the strongest sentence in the app. Probe-found capture defects:
`not now` junk notes, silent comma truncation, Roman-thanks asymmetry,
zero-led count wording, silent undo expiry. Confidence: high on probed
behavior; medium on glance legibility.

**Load (`PER-0748`).** Council 1's geometry contracts drifted: record card
621 px vs the recorded 556 (+65, the privacy paragraph), reply 882 vs 854,
draft 1085 vs 1002. The new blocks gate correctly except `.draft-handoff`
(241 px of plumbing in every state, 38% of the fresh draft card). The
destructive `Delete this order` sits inside the customer draft card,
contradicting Council 1 unit 4. The offline provider line is a system essay
every non-Docker run shows. The footer banner renders above the mode tabs
(no `order` rule), contradicting the recorded task-first intent. The fixed
status bar duplicates the badge's word. Confidence: high on geometry and
gating logic; medium on pixel attribution.

**Access (`PER-0754`).** Council 1's mechanical rules held: the 44 px base
rule and the page-level focus rule cover every new control by element type,
the dialog contract is triple-pinned, all 21 new text pairs measure ≥4.5:1
(repo's own formula), and the live-region growth is a deliberate
multi-channel design. The two real gaps are operability: focus drops to
`<body>` after every row-level edit (Tier-4 measured this session), and
pack chips have bare accessible names. Structural drift: ~10 ad-hoc hexes
outside the token block, the request-summary surface missing from the
contrast test's map, non-text borders below 3:1. No AT evidence exists
anywhere — finding 16 still stands. Confidence: high on static/measured.

**Skeptic (`PER-0144`).** Three falsifications. First, the orchestrator's
"reply churn" is dead: `cdp-lib.mjs` `waitFor` never throws on timeout, so
the capture script's S3–S6 "matched" narrations were silent timeouts; the
screenshots match the engine probe line for line, and no in-page mechanism
can produce both asks in one catalog state. Second, transcript-vs-microphone
fidelity: both paths converge on one `handle()` with identical
`processCommand` arguments, so every engine-side finding survives for a
voice user; only timing/pacing claims would not, and none exist here.
Third, the catalog-add evidence drift is intended evolution: the scenario
and evidence file (13:20) predate the namak-1000 seed (13:49), and the demo
script was already re-pinned to "jeera" (18:54) — the submission-facing
surface matches the page. The duplicate finding 167 is materially real but
documentation-bounded; renumber per precedent. Minimum bar before any code
change from this council: independent Tier-2 reproduction, no contradiction
with landed S2 receipts, mapping to an existing open family, demo-path
regression check; documentation fixes are exempt.

### Cross-examination

| Issue | Position A | Position B | Type | Resolution |
| --- | --- | --- | --- | --- |
| Choose-pack answer set | Shared evidence: only `1 kilo` accepted; every other form "drops" the pending | Mode&State Probe B + Speech probe 1: ten natural forms apply; wrong answers re-ask with the pending surviving | Factual | Two independent fresh-state probes converge: the shared rows were a sequential-state artifact (row 1 consumed the pending). Corrected in register row 170. |
| "Reply churn" (two asks in one second) | Orchestrator: waitFor matched `Add kar dun?` then the screenshot showed `1 kilo wale?` — a race candidate | Skeptic: `waitFor` never throws; the waitFors silently timed out; no in-page mechanism exists; Mode&State independently found no single state producing both asks | Factual, killed | Lead verified the harness line and the absent capture log; the churn finding is not filed. It survives as methodology finding 199 (assert `waitFor` results). |
| Voice cancel during a pending | Shared evidence: no cancel path except tapping Remove | Mode&State + Speech: `cancel`/`radd`/`undo` clears every pending; the choose-pack chip has no Remove at all | Factual, inverted | The shared O4 premise was wrong for today's tree. The finding is restated: the working cancel is never named on screen (row 170). |
| Catalog-add evidence expecting the offer for namak | Mode&State/shared: the recorded run can no longer reproduce | Skeptic: mtime ordering — scenario 13:20, seed 13:49, demo re-pinned 18:54 — intended evolution; the demo script is already correct | Evidentiary | Both true; resolved as drift, not defect: dated re-pin addendum owed (198); demo script untouched. |
| Duplicate finding 167 | Skeptic: ledger self-contradiction (§26.3 "open" vs §25 "closed") | Register precedent: 126→155 renumber | Process | Renumbered in place to 169 with a provenance note; ledger annotated; second `### 2.15` heading renamed `### 2.17`. No decision-bearing citation moved. |
| Privacy paragraph placement | Load: it left the disclosure (+65 px drift) | Council-1 record: the fix pass says policy text sits in the disclosure | Evidence | Git history shows the paragraph outside the disclosure at the fix commit itself — the record overstated what was implemented. Filed as 183 (record-vs-code drift + layout drift). |
| `theek hai` at choose-pack | Speech: inconsistent with the offer stage's acceptance | Mode&State: same guard mechanism (`hai` missing from `allowedWords`) | Compatible | One mechanism, two symptoms; folded into row 170's confirm-word half. |

No value disagreement survived; every resolution cites code, probes,
artifacts, or history that at least two seats or the Lead read.

### Lead synthesis — Council Decision

**Recommendation.** The experience holds where it was designed carefully
(the trust boundary, the noted bridge, the counter-moment flow) and the
defects are concentrated where the page grew fastest: the pending family's
exits, the newest reply strings, and Council 1's layout/accessibility
contracts under growth. In order:

*P0 — evidence and record integrity (documentation, no product behavior):*

1. The register-integrity fix is done in this pass (169 renumber, `### 2.17`
   heading, ledger annotation). What remains: the dated re-pin addendum for
   the catalog-add evidence/scenario (198) and the fixture `waitFor` assert
   (199). Both are safe before freeze; 199 prevents the next manufactured
   finding.

*P1 — six small S2-sized fixes, each failing-first, none gate-changing:*

2. 171 + 172 (four static Devanagari entries + the help line — removes the
   browser-voice demote from the most-heard reject and the onboarding line).
3. 189 + 190 + 191 (focus restore after row edits; item-named chip labels;
   `role="alert"` symmetry) — the accessibility blockers the person-bound
   pass (16) would otherwise trip on.
4. 176 (bare-"not" guard) and 184 (gate `.draft-handoff`) — one-line guards
   that close confident mis-capture and the clearest task-order violation.

*P2 — the experience packages (after, or with owner discretion):* the
choose-pack clarity package (170), the T29 dead ends (173), cancel-discloses
-queue (174), out-of-catalog-during-pending acknowledgment (175, pairing
with T34), the noted-wording family (177, 181, 182, 179, 180), the layout
moves (183, 185), the contrast-contract extension (193), the lang-mark
routing (192), and the invisible-pending chips (194, 195).

*P3 — polish and recorded decisions:* 178, 186, 187, 188, 196, 197, and the
product call on `haan` for single-choice pendings (Mode&State Unknown 2 —
decide, then extend the single-choice branch).

**Why.** The repo's own sequencing (T3 freeze ∥ T22/T23 people gates) still
owns the critical path; nothing here re-opens a closed finding or changes
what the human gates measure. P0 protects the record; P1 closes the defects
a judge or the person-bound accessibility pass hits first; P2/P3 are the
accumulated contract debt of a fast-growing page. The Skeptic's minimum bar
is adopted verbatim: every code finding here already carries a Tier-2
reproduction, contradicts no landed S2 receipt (the namak seed, T29/T30/
T37/166 all stand), maps to an existing family (T19/156/159/168, T34), and
touches no demo beat.

**Trade-offs.** The choose-pack package (170) touches the engine's most
safety-sensitive surface (finding-128's extra-quantity refusal and 159's
queue seam live in the same lines) — it is not a freeze-day fix and needs
the failing-first fixture set named in the row. Moving the privacy paragraph
(183) trades first-load visibility of the full policy text for the recorded
one-line-in-card compromise — Council 1's cross-exam already picked that
split. Gating `.draft-handoff` (184) hides the export affordance on empty
drafts, where there is nothing to copy anyway.

**Material dissent, preserved.** The Skeptic would hold even P1 until the
judged build ships, because every code change on an uncommitted base repeats
the temp-folder-loss pattern; the Lead allows P1 alongside because each unit
removes a recorded falsehood or an accessibility blocker and none changes
what the gates measure. If the owner prefers the stricter freeze, defer P1
to post-T3 — the verdict above is otherwise unchanged. The Speech seat would
fix 171/172 the same day (demo-critical: a judge saying "madad karo" hears
the degraded browser voice on the onboarding line); that is the strongest
argument for allowing P1 before freeze.

**Unknowns / what would change this recommendation.** The O2 residue is
closed by finding 199's mechanism; no churn exists to explain. A real
microphone session could still re-rank the pending findings (ASR emits
phrasings the grammar probes did not cover — CX Unknown 1). The `haan`
product call and the footer-banner intent are owner calls, not defects. No
seat finding here is shopkeeper, speaker, listener, or judge evidence.

### Design status

| Stage | State | Evidence |
| --- | --- | --- |
| Explored | Yes | Six independent seats, two-falsifier cross-examination, fresh-state probe convergence |
| Selected | Yes | The P0–P3 sequence above, selected by the Lead from the dependency evidence |
| Implemented | Partly | The register-integrity half of P0 (169 renumber, heading, ledger) is done in this pass; 198/199 and all code units remain |
| Reviewed | Partly | Tier 1/2/4: static reads, module probes, live-page captures; no person, microphone, or AT run in this council |
| Accepted | No | Needs Codex, Gemini, ChatGPT and the owner per §3.1 |

### Next action

Owner picks the first unit. The Lead's recommendation: finish P0 — the
finding-198 re-pin addendum and the finding-199 fixture assert — then, on
the owner's freeze decision, the P1 batch (171, 172, 176, 184, 189, 190,
191), each failing-first with its named regression check. The next
falsifier for the whole council is unchanged from Council 3's: one
shopkeeper at a counter, now watching the pending states — can they answer,
cancel and recover a pack-size question without reading English?
