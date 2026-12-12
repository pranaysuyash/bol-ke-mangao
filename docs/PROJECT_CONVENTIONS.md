# Project conventions — Bol Ke Mangao

Durable working agreement for agents and maintainers. Date: 9 December 2026.

This is the project-level instruction document. It is read as a repository doc
(source 7 in the agent-start order), not as a generated surface.

## Why not a root `AGENTS.md`

The agent-start kickoff prompt names `<repo>/AGENTS.md` as the local instruction
surface. In practice the agent tooling around agent-start regenerates or
overrides that file, so an edited copy is not durable. The content therefore
lives here. Root `AGENTS.md` is not maintained in this repository.

Fixed on 9 December 2026 in the generator: when a project has
`docs/PROJECT_CONVENTIONS.md`, the kickoff prompt names that document as source
3 and says a root `AGENTS.md` is generated or compatibility-only. Projects
without this file keep the old `AGENTS.md` line. Do not hand-edit a generated
file; edit this document.

## Instruction order

1. `/Users/pranay/AGENTS.md`
2. `/Users/pranay/Projects/AGENTS.md`
3. the generated repo-level instruction file, if present
4. `OPERATING_DOCTRINE.md` (generated copy; canonical source is
   `/Users/pranay/Projects/agent-start/doctrines/OPERATING_DOCTRINE.md` v8.3)
5. the specialist doctrine that fits the work, from the same canonical root
6. `.agent/AGENT_KICKOFF_PROMPT.txt` and `.agent/SESSION_CONTEXT.md`
7. this file and the project docs below

Live code and runtime outrank every doc. If two active instructions conflict,
cite both paths and ask only when the conflict changes the plan, authority,
ownership or runtime state.

## What this project is

A voice-first prototype for an owner-run kirana shop in Patna. It captures a
restocking draft and separate customer drafts, reviews them on screen, and saves
them in browser storage on the current device. Nothing is sent to a supplier or
a customer. No account, no server-side data store, no analytics.

Known limits: three catalog SKUs, a rule-based parser, and unverified real-human
speech reliability. Do not describe the product as production-ready.

## Commands

```sh
npm test                      # node --test tests/*.test.js (the count is not fixed here)
python3 -m unittest discover -s tests -p 'test_*.py'   # Python suite (unittest; pytest is not required)
npm start                     # node server.js, 127.0.0.1:3000 by default
docker compose up --build     # app + local speech service, port published on loopback
(cd submission/pitch-refresh && npm run build)   # deck PPTX
```

- Run the Python suite from the repository root with the unittest command above
  (3 tests as of 11 December 2026). Running `python3 tests/test_transcription.py`
  directly fails on the `asr` import because the script directory, not the root,
  lands on `sys.path`; the module form (`python3 -m unittest tests.test_transcription`)
  is equivalent. `tests/integration/asr-body-boundaries.py` is a container-only
  script, not part of either suite.

- The app has no dependencies. Do not run `npm install` at the repository root.
- `HOST=0.0.0.0` is an explicit opt-in for LAN access. Keep the default loopback.
- `npm install` inside `submission/pitch-refresh` can fail with
  `UNABLE_TO_GET_ISSUER_CERT_LOCALLY`. Use the `NODE_EXTRA_CA_CERTS` workaround
  recorded in that folder's README.
- Use a high port such as 39999 for tests. Do not disturb a running user server.

## Repository map

| Path | Owns |
| --- | --- |
| `public/engine.js` | Catalog, normaliser, draft state machine, save validation |
| `public/customer-orders.js` | Customer metadata grammar; storage read, migrate and serialize; `applyCustomerDetails`, delete/undo helpers, `clearCustomerStorage` |
| `public/restock-storage.js` | Restock storage snapshot semantics and `clearRestock` |
| `public/app.js` | DOM, speech capture, playback, mode switching, save orchestration |
| `public/ids.js` | Draft id creation with the insecure-context fallback |
| `public/speech-text.js` | Spoken-word table (every catalog name needs an explicit Devanagari entry; test-guarded) and reply language marks |
| `public/voice-errors.js` | Speech status/error/navigation strings, the fallback counter, capture guard and engine choice. One module carrying several small concerns: split at next touch, not as a rewrite (finding 164) |
| `public/copy-sync.js`, `public/device-copy.js`, `public/draft-lock.js`, `public/draft-safety.js` | The device-copy store and the copy/lock/unsaved-work decisions beside storage. Contract edges (written(null), uid charset, the dead `बीस` entry) are recorded as backlog finding 165, not fixed ad hoc |
| `public/index.html`, `public/style.css` | Markup and styles; Hindi text needs `lang` marks |
| `server.js` | Static files, API, Origin check, bind resolution |
| `asr/` | Local speech service (Docker only) |
| `tests/` | Node tests; `tests/browser-fixtures/` is manual-only |
| `docs/AUDIT_BACKLOG.md` | Single ordered list of open work, state and evidence |
| `docs/AUDIT_AND_IMPLEMENTATION_PLAN.md` | Dated audit record and evidence |
| `docs/DESIGN_COUNCIL.md` | Dated design council records: roster, evidence, directions, design status |
| `docs/SHOPKEEPER_PERSPECTIVE.md` | Target-user hypothesis for the kirana shopkeeper; not a canonical persona |
| `docs/evidence/` | Rendered captures and fixtures used as review evidence |
| `docs/PRIVACY_AND_COST_POLICY.md` | What leaves the device, vendor terms, budget limits |
| `docs/WORKLOG.md` | Dated prototype log |
| `research/EXPLORATION_MAP.md` | Research frontiers, hypotheses, open questions |
| `lab/AUDIT-LEDGER.md` | Sampling ledger |
| `submission/` | Deck, demo script, submission status, git-ignored archives |

## Non-negotiables

- **Never build or publish from a temporary folder.** Work in this checkout. The
  first release was lost this way.
- **Nothing is sent to a supplier or customer.** Keep every no-send statement
  true in code, replies, docs and the deck.
- **Do not log, store or upload audio.** Recordings exist only for the
  transcription request. Replies are generated, not recorded.
- **The default bind stays `127.0.0.1`.** `Dockerfile` and `docker-compose.yml`
  keep the container opt-in, and tests read both files. Do not weaken either.
- **The speech service never gets a published port.** `asr/service.py` binds
  `0.0.0.0` inside its own container and has no authentication, so safety comes
  from Compose giving it `expose` only. A `ports:` entry would put a billable,
  unauthenticated route on the host. `tests/server-bind.test.js` reads
  `docker-compose.yml` and fails if one appears.
- **One canonical module per concern.** Extend the table above; do not add
  `-v2` files, shadow stores or a second parser.
- **Personal data is minimal.** A customer name and note are the only personal
  fields. Do not add retention the user cannot see or remove. A saved order is
  deleted at once and the undo copy lives in memory only; never add a hidden
  copy that survives a reload.
- **No Git mutation without explicit approval in the current conversation.** No
  `git add`, commit, push, reset, checkout, stash or branch change. No agent
  co-author trailers.
- **Do not publish, deploy, submit or send anything** without a separate,
  explicit approval.

## Working rules

- Read `docs/AUDIT_BACKLOG.md` first. It is the only ordered list. Change state
  there, with evidence, in the same pass as the code.
- Update the dated record (`docs/WORKLOG.md`, audit plan, exploration map) when
  behavior, evidence or a decision changes. Chat is not the durable record.
- Before removing anything, apply the supersession check: git history, the
  artifact's own docs, and any standing decision. Unused is not a reason to
  delete. Salvage useful behavior into the canonical path first.
- Owner decisions are listed in the backlog. Do not choose one silently. Do the
  safe work around it and report the exact question.
- Use the skill stack when a domain skill exists: search
  `/Users/pranay/.agents/skills` and OpenSpace before writing a new helper or
  repeating a known procedure. Do not create a second skill catalog.
- For consequential review, use the persona council through the resolver named
  in `/Users/pranay/Projects/AGENTS.md`. Do not invent a persona or a seat.
- Research current external facts when a claim depends on them, and cite the
  source in the durable doc.

## Evidence standard

Use doctrine tiers: Tier 1 static, Tier 2 targeted test, Tier 3 integration,
Tier 4 live browser/device, Tier 5 production-like. Label test sensitivity: S1
passes, S2 failed before the fix, S3 a deliberate mutation makes it fail.

- A defect fix needs an S2 check. A load-bearing invariant should reach S3.
- A UI change needs a before/after capture of the same region, or an explicit
  statement that the screen was not viewed.
- A passing unit test does not prove browser, microphone, speech or deployment
  behavior. Say what was not checked.
- `npm test` is the required check for code changes. Run the narrowest extra
  check that the change needs, not the whole world.

## Definition of done

1. Behavior matches the request, and the backlog says so with evidence.
2. The change extends the canonical module and preserves existing behavior.
3. Tests cover the new rule at the right tier, with S2 where a defect is fixed.
4. Docs, worklog and exploration map are current.
5. The completion report states what changed, what was checked, what was not
   checked, and which decisions remain open.
