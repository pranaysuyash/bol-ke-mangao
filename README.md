# Bol Ke Mangao

A voice-first prototype for a kirana shopkeeper to capture and review a restocking draft, with separate customer drafts. Built for the Scaler × Wispr Flow hackathon.

## Repository rules

This folder is the only working copy of this project. It is a Git repository with the full history, and its remote `origin` is `https://github.com/pranaysuyash/bol-ke-mangao.git`.

**Never build or publish from a temporary folder.** No `mktemp`, no `/tmp`, no `/var/folders`, no copied tree that is thrown away after the push.

Why this rule exists: the first submission release was built in a macOS temp folder (`/var/folders/.../bol-ke-mangao-release-*`) that already had no Git history, and the repo was created from there with `gh repo create --source .`. The operating system later deleted that folder. The history on GitHub is all that is left of it, and the public repo does not match the work in this folder. Do not repeat this.

To publish a change:

1. Work in this folder only.
2. Run `npm test`.
3. Commit here: `git add -A` then `git commit -m "..."`.
4. Push from here: `git push origin main`.

If you need a new remote repository, create it after step 3 from this folder with `gh repo create <name> --source . --push`. Do not copy the tree somewhere else first.

`git status` must be clean before you call a release done.

The long, dated prototype log is in [`docs/WORKLOG.md`](docs/WORKLOG.md). Audit findings are in [`docs/AUDIT_AND_IMPLEMENTATION_PLAN.md`](docs/AUDIT_AND_IMPLEMENTATION_PLAN.md).

## Rights and use

Copyright © 2026 Pranay Suyash. All rights reserved. This repository is public solely to enable hackathon submission and evaluation. It is not open-source software. Viewing and running the code for the Scaler × Wispr Flow hackathon evaluation is permitted. No other license or permission to copy, modify, redistribute, or use this project is granted, except as required by applicable law. Third-party components and models remain subject to their own licenses.

## Run

Install Docker and Docker Compose, then run:

```sh
docker compose up --build
```

Open http://localhost:3000. The main screen starts without a `.env` file or API key. The first build downloads the pinned speech models and other dependencies, and may take time and disk space. `.env.example` lists optional configuration. The pinned Shruti model runs locally first, even if a key is present. The Shruti build was exercised on Linux ARM64. Linux AMD64 has a configured binary but remains unverified. Review the transcript before applying it. Operators can explicitly enable OpenAI fallback for empty local results using the key and positive limits in `.env.example`. The service reserves one call and an estimated cost in a persistent SQLite ledger before sending audio. It stops when either limit is reached. Actual billing is determined by OpenAI.

## What the prototype does

- Add supported tea and sugar pack quantities; ambiguous corrections request clarification.
- Keep restocking and customer drafts separate, with optional customer names and notes.
- Review the draft before explicitly saving it in browser storage on the current device. Nothing is sent to a supplier or customer.
- Use the labelled transcript field when microphone recognition is unavailable. Browser data deletion or changing origin or device can make saved drafts unavailable.

The catalog and command grammar are deliberately limited. Recognition can mishear names, items and quantities; check the transcript and draft. Full live-human voice reliability, shopkeeper validation, and device accessibility remain unverified. Audio replies use a local Hindi voice with browser fallback.

## Tests

With Node.js 20 or newer, run `npm test`. Python and speech-service integration checks are under `tests/`; they require their respective environments. Tests do not establish real-world speech accuracy.

## Third-party components

The speech-service Dockerfile fetches pinned upstream components, including Shruti, the Cactus inference CLI, and tiny-voca Hindi. Their respective licenses and notices apply; the Docker image retains tiny-voca's upstream license and notice. The rights statement above applies to the original project code, not to those third-party components.
