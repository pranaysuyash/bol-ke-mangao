# Bol Ke Mangao

A voice-first prototype for a kirana shopkeeper to capture and review a restocking draft, with separate customer drafts. Built for the Scaler × Wispr Flow hackathon.

## Rights and use

Copyright © 2026 Pranay Suyash. All rights reserved. This repository is public solely to enable hackathon submission and evaluation. It is not open-source software. Viewing and running the code for the Scaler × Wispr Flow hackathon evaluation is permitted. No other license or permission to copy, modify, redistribute, or use this project is granted, except as required by applicable law. Third-party components and models remain subject to their own licenses.

## Run

Install Docker and Docker Compose, then run:

```sh
docker compose up --build
```

Open http://localhost:3000. The main screen starts without a `.env` file or API key. The first build downloads the pinned speech models and other dependencies, and may take time and disk space. `.env.example` lists optional configuration. If `OPENAI_API_KEY` is supplied to Compose, recorded speech is sent to OpenAI for transcription and may incur charges. Without it, the app uses an experimental local recognizer: review its transcript and press **Use transcript** before it changes the draft.

## What the prototype does

- Add supported tea and sugar pack quantities; ambiguous corrections request clarification.
- Keep restocking and customer drafts separate, with optional customer names and notes.
- Review the draft before explicitly saving it in browser storage on the current device. Nothing is sent to a supplier or customer.
- Use the labelled transcript field when microphone recognition is unavailable. Browser data deletion or changing origin or device can make saved drafts unavailable.

The catalog and command grammar are deliberately limited. Recognition can mishear names, items and quantities; check the transcript and draft. Full live-human voice reliability, shopkeeper validation, and device accessibility remain unverified. Audio replies use a local Hindi voice with browser fallback.

## Tests

With Node.js 20 or newer, run `npm test`. Python and speech-service integration checks are under `tests/`; they require their respective environments. Tests do not establish real-world speech accuracy.

## Third-party components

The speech-service Dockerfile fetches pinned upstream components, including faster-whisper and tiny-voca Hindi. Their respective licenses and notices apply; the Docker image retains tiny-voca's upstream license and notice. The rights statement above applies to the original project code, not to those third-party components.
