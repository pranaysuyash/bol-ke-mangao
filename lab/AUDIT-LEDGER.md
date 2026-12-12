# Audit sampling ledger

Purpose: record which artifact each audit draws, so later runs can weight by
staleness. This is a new file; no ledger existed before 2026-12-09.

## Run 1 — 2026-12-09

- Repo under audit: public clone of `github.com/pranaysuyash/bol-ke-mangao`
  (HEAD `b1d05b8`, 4 commits) plus the local working copy at
  `/Users/pranay/Projects/scaler-wispr-hackathon` as live state.
- Local folder has no `.git`. Its tracked files are byte-identical to `b1d05b8`
  except `README.md` and `.gitignore`.
- Sampling runbook: none found. Fallback applied: staleness_weighted with a
  seeded in-tier shuffle.
- Seed: `2026-12-09-bkm-audit-01`. Candidates sorted by path, then shuffled with
  `random.Random(seed).shuffle`.
- Exclusions: `research/.kokoro-venv/`, `research/ggml-build-source/`,
  `research/tiny-voca-build/`, `**/__pycache__/`, `.agent/`, `.freebuff/`,
  `docs/context/`, deck-render JPGs, `*.zip`, `*.mp4`, `*.pptx`, `*.pdf`.
- Pool: 61 artifacts (DOC 11, CODE 37, IMAGE 13). Tier 1 (no recorded audit) 34,
  Tier 2 (audited 30 Nov) 27.
- Draw: Tier 1 index 0 = `submission/pitch-refresh/assets/kirana-editorial.png`
  (IMAGE). Not re-rolled.
- Baseline at audit start: `npm test` 50/50 pass, Python 3/3 pass.

### Audited artifacts (recorded for future staleness weighting)

| Artifact | Date | Note |
| --- | --- | --- |
| submission/pitch-refresh/assets/kirana-editorial.png | 2026-12-09 | draw; orphan asset confirmed |
| submission/pitch-refresh/make-pitch.cjs, README.md | 2026-12-09 | asset references and rebuild path |
| public/index.html, public/app.js, server.js, asr/service.py | 2026-12-09 | LAN binding, UUID, language marking |
| public/engine.js, customer-orders.js, restock-storage.js, draft-lock.js | 2026-12-09 | storage and parser review |
| docker-compose.yml, Dockerfile, asr/Dockerfile, .env.example | 2026-12-09 | binding and model pinning |

### Findings index

See `docs/AUDIT_AND_IMPLEMENTATION_PLAN.md` findings 34–38 (added 2026-12-09).

### Implementation close-out — 2026-12-09

Findings 34–38 were implemented the same day. Re-audited artifacts:

| Artifact | Note |
| --- | --- |
| server.js | bind default moved to loopback; handler extracted for tests |
| public/ids.js | new; `getRandomValues` fallback for insecure origins |
| public/app.js | `makeCustomer` uses the helper |
| public/index.html | language-of-parts marking |
| Dockerfile, docker-compose.yml, README.md | container bind opt-in and its documentation |
| submission/pitch-refresh/package.json, README.md | portable rebuild, corrected provenance |
| tests/server-bind.test.js, tests/ids.test.js | new regression checks |

Staleness weighting: these artifacts are now Tier 2 (audited and changed 2026-12-09). The deck PDF, the built PPTX and the pitch assets keep their 30 November date and stay Tier 1 until they are rebuilt or reviewed.

### Inventory pass — 2026-12-09

A full first-principles review read every front-end module, `asr/transcription.py`,
`docs/SHOPKEEPER_PERSPECTIVE.md`, `submission/SUBMISSION-STATUS.md` and the
directory layout. It opened findings 39–58 and wrote `docs/AUDIT_BACKLOG.md`.
No item from that pass was implemented, so the Tier 2 marking above stands.
Newly audited artifacts: `public/ids.js`, `public/draft-safety.js`,
`public/style.css`, `submission/make-deck.cjs`, `tests/*.test.js`,
`docs/SHOPKEEPER_PERSPECTIVE.md`, `submission/SUBMISSION-STATUS.md`, and the
contents of `submission/` (11 archives, 4 videos).

## Run 2 — 2026-12-11 (v6.1)

- Seed: `2026-12-11-bkm-audit-v61-run2` (lexicographic sort, `random.Random(seed).shuffle`, Tier 1 index 0).
- Pool: 117 (DOC 18, CODE 61, IMAGE 38); Tier 1: 101, Tier 2: 16, Tier 3: 0. Same exclusions as Run 1.
- Draw: `docs/evidence/finding-92-before-mobile.png` (IMAGE). Not re-rolled. HEAD `bac3a4a` + dirty scope at audit time.
- Full report: `lab/AUDIT-2026-12-11-v61-run2.md`. Verdict: PARTIAL (pytest native + Tier-4 phone/SR blocked; persona expansion Named-only).
- Baseline: `npm test` 137/137; Python unittest 3/3.
- New audited artifacts: chosen PNG (now Tier 2 for future runs until changed), `public/device-copy.js` (second-surface pass, ISSUE-001).
