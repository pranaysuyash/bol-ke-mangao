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
