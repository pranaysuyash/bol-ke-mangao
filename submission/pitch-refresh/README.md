# Bol Ke Mangao pitch refresh

30 November 2026. Local editable presentation refresh. The original pitch PDF and PPTX remain in the parent directory. Nothing here implies publication or submission.

This nine-slide deck uses a generated editorial concept image with selective cobalt colour on the phone casing, an editable reconstructed product diagram, an interaction diagram and a native editable PowerPoint chart. The cover is labelled as generated imagery, and the product graphic is explicitly a redraw, not a screenshot. The diagram uses the fictional 4 × 100 g and 2 × 500 g order seen in an isolated local browser after typing a transcript. Speech, microphone capture and paid services were not used in that preview.

This builder is the canonical deck source (audit decision 50, 10 December 2026). Three claims that existed only in `submission/make-deck.cjs` moved into it on that date: the ASUSE 2025 figure, the trust-boundary sentence, and the admission that the synthetic microphone test was garbled. The ASUSE figure is 7.92 crore unincorporated non-agricultural establishments in manufacturing, trade and other services in India (ASUSE 2025, survey period January–December 2025), checked against the PIB release `pib.gov.in/PressReleasePage.aspx?PRID=2244457` on 10 December 2026. The green builder is kept only as a historical archive and must not be built for submission.

The revenue chart is hypothetical scenario arithmetic at an unvalidated ₹100 per shop per month, not a market estimate: 10,000 shops = ₹1.2 crore; 50,000 = ₹6 crore; 1,00,000 = ₹12 crore annually. Live-human voice reliability, shopkeeper adoption and willingness to pay remain unproven.

## Rebuild

Prerequisites: Node.js 20 or newer, and LibreOffice for the PDF step (`soffice` on `PATH`). Nothing else on this machine is required.

```sh
cd submission/pitch-refresh
npm install
npm run render      # make-pitch.cjs, then soffice to PDF
```

If `npm install` stops with `UNABLE_TO_GET_ISSUER_CERT_LOCALLY`, Node does not trust the certificate chain that this network uses. Export the system roots to a temporary file and point Node at it for that one command. On macOS:

```sh
security find-certificate -a -p /System/Library/Keychains/SystemRootCertificates.keychain > /tmp/roots.pem
NODE_EXTRA_CA_CERTS=/tmp/roots.pem npm install
rm /tmp/roots.pem
```

On another system, use its own CA bundle in place of the exported file. If a work proxy also signs traffic, ask for that proxy's root certificate and add it to the same file. Tested on 9 December 2026 on this machine with Node 24.23.0: the export held 151 certificates, the install added 19 packages, and `require('pptxgenjs')` loaded. `node --use-system-ca` and an npm `--use-system-ca` flag did not help here.

`npm run build` writes the PPTX only, and `npm run pdf` converts an existing PPTX. The deck source is `make-pitch.cjs`; `pptxgenjs` is declared in this folder's `package.json`, so no external `NODE_PATH` is needed. Before 9 December 2026 the rebuild steps pointed at `/Users/pranay/.cache/codex-runtimes/...` and a plugin-local `soffice.py`, so the deck could not be rebuilt on another machine.

The PPTX skill structural validator passed on the 30 November version. That PDF was rendered and all eight slides were visually checked. PowerPoint-device rendering and current submission eligibility were not checked.

On 10 December 2026 the PPTX was rebuilt with nine slides from the merged builder. The PDF was **not** rebuilt, because this machine has no `soffice`, so `Bol-Ke-Mangao-Pitch-Professional.pdf` is still the 30 November eight-slide file. Run `npm run pdf` on a machine with LibreOffice, then check all nine slides in the new PDF before anyone relies on it. The new PPTX was checked only by extracting its slide text; no slide has been looked at.

## Image provenance

`assets/kirana-monochrome.png` was generated using the built-in image generation tool. Prompt: premium monochrome documentary-style illustration of an Indian neighborhood shopkeeper noticing shelves while holding a smartphone; a customer softly out of focus; unbranded goods, contemporary setting, directional light, no beige, text, logos, interface, watermark or implication of a real customer.

Cover revision: ImageGen added selective cobalt colour to the phone casing in `assets/kirana-cobalt-phone.png`. The current cover uses that cobalt revision, not the monochrome original; the original remains available.

Cover proportion check: compare the source aspect ratio after applying the exported PowerPoint crop with the placement frame ratio, then inspect the rendered PDF cover.

Slide 2 uses `assets/reorder-notebook.png`, generated with ImageGen from a brief for a monochrome grocery-counter notebook, tea packets and a cobalt pencil. Both exported image crops were checked against their frame proportions.

## Preserved, not used by the current deck

These files are kept as alternatives. No script, page or document references them, and the current deck does not use them. Do not delete them without an owner decision.

| File | What it is |
| --- | --- |
| `assets/kirana-monochrome.png` | Original monochrome cover concept, before the cobalt revision. |
| `assets/kirana-editorial.png` | Full-colour drawn editorial illustration, not the monochrome concept the earlier text described. |
| `assets/kirana-counter.jpg` | Reference counter photograph. |

The ChatGPT review informed slides 3–7. The current commercial slide replaces the earlier revenue chart with a pricing test. Slide 3 uses the exact typed input and an editable reconstruction. Pilot numbers are proposed targets.
