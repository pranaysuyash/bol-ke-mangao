# Bol Ke Mangao pitch refresh

30 November 2026. Local editable presentation refresh. The original pitch PDF and PPTX remain in the parent directory. Nothing here implies publication or submission.

This eight-slide deck uses a monochrome generated editorial concept image, an editable reconstructed product diagram, an interaction diagram and a native editable PowerPoint chart. The cover is labelled as generated imagery, and the product graphic is explicitly a redraw, not a screenshot. The diagram uses the fictional 4 × 100 g and 2 × 500 g order seen in an isolated local browser after typing a transcript. Speech, microphone capture and paid services were not used in that preview.

The revenue chart is hypothetical scenario arithmetic at an unvalidated ₹100 per shop per month, not a market estimate: 10,000 shops = ₹1.2 crore; 50,000 = ₹6 crore; 1,00,000 = ₹12 crore annually. Live-human voice reliability, shopkeeper adoption and willingness to pay remain unproven.

## Rebuild

From the project root:

```sh
NODE_PATH=/Users/pranay/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules node submission/pitch-refresh/make-pitch.cjs
python3 /Users/pranay/.codex/plugins/cache/claude-cowork/anthropic-skills/1.0.0/skills/pptx/scripts/office/soffice.py --headless --convert-to pdf --outdir submission/pitch-refresh submission/pitch-refresh/Bol-Ke-Mangao-Pitch-Professional.pptx
```

The PPTX skill structural validator passed on this version. The PDF was rendered and all eight slides were visually checked. PowerPoint-device rendering and current submission eligibility were not checked.

## Image provenance

`assets/kirana-monochrome.png` was generated using the built-in image generation tool. Prompt: premium monochrome documentary-style illustration of an Indian neighborhood shopkeeper noticing shelves while holding a smartphone; a customer softly out of focus; unbranded goods, contemporary setting, directional light, no beige, text, logos, interface, watermark or implication of a real customer. Earlier generated assets remain preserved in the same folder but are not used by the current deck.

Cover revision: ImageGen added selective cobalt colour to the phone casing in `assets/kirana-cobalt-phone.png`. The original monochrome image remains available.

Cover proportion check: compare the source aspect ratio after applying the exported PowerPoint crop with the placement frame ratio, then inspect the rendered PDF cover.

Slide 2 uses `assets/reorder-notebook.png`, generated with ImageGen from a brief for a monochrome grocery-counter notebook, tea packets and a cobalt pencil. Both exported image crops were checked against their frame proportions.

The ChatGPT review informed slides 3–7. The current commercial slide replaces the earlier revenue chart with a pricing test. Slide 3 uses the exact typed input and an editable reconstruction. Pilot numbers are proposed targets.
