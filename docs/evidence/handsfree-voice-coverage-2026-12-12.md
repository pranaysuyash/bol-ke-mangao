# Hands-free voice coverage — probe and fixes, 12 December 2026

Question: can the shopkeeper run the counter flow by voice alone — add,
clarify, correct, save, customer name/note, mode switch, stop — without
touching the screen? Method: 36-case phrase battery through the live
engine (`research/bench-2026-12-12/handsfree_probe.mjs`, fresh/seeded
states), customer phrases additionally through the app-layer
`parseCustomerDetails` path, then fixes for the safe subset. Suite after:
173 pass / 0 fail. Typed-transcript evidence (Tier 2); no human voice run.

## Works by voice today (probed)

| Flow | Phrases | Notes |
| --- | --- | --- |
| Add (single product, explicit pack) | "chai 100 gram ke 4 packet likho" | Exact packs/quantities |
| Clarify by pack | "100 gram", "sau gram wali" after "chai teen kar do" | Rows unchanged until answered |
| Clarify by relative pack | "chhoti wali", "badi wali" | **New 12 Dec**: smallest/largest pending pack |
| Correct exact | "chai 100 gram 6 packet kar do" (seeded) | Sets quantity, readback required |
| Cancel pending | "cancel" / "radd" / "undo" during clarification | Clears pending, rows kept |
| Save | "draft save karo", **"save karo", "save kar do", "save"** | Bare forms **new 12 Dec**; all-save-words only, mixed save+item still never saves same-turn |
| Save (Devanagari) | "ड्राफ्ट सेव करो।" | Fixed earlier same day (`करो` mapping, benchmark case 06) |
| Customer name | "customer ka naam Anita" (customer mode; restock mode auto-switches + transcript review) | Field edited, check on screen |
| Customer note | "note kal subah lena hai"; "note karo kal subah…" (karo stripped, **fixed 12 Dec**) | Separate turn from items |
| Mode switch | "customer order", "restock" | **New 12 Dec** app-layer `voiceNavigation()` → same `switchMode` as buttons |
| New customer | "naya order" / "new order" | **New 12 Dec**, app-layer, creates blank order |
| Stop reply | "ruk jao" / "stop karo" | **New 12 Dec**, app-layer → existing Stop-the-reply (resolves not-played, review stays open) |

## Safely rejects today (no wrong mutation; completion needs another turn or the screen)

| Phrase family | Example | Why |
| --- | --- | --- |
| Two products, one utterance | "do packet chini aur teen packet chai"; explicit-pack variant | Engine takes one item per turn by design (finding 125/T19) |
| Negation correction | "chai ke chaar nahi, chhe kar do" | No negation grammar; quantities are absolute-set only |
| Relative add/subtract | "das packet aur jod do", "2 kam kar do" | No delta operations (T19) |
| Remove by voice | "pehle wala hata do", "chai hata do" | On-screen Remove exists (73); voice remove is T19 |
| Undo last change by voice | "galti ho gayi wapas karo" | No undo stack for draft edits (delete-undo exists for orders) |
| Mixed name/note + item | "customer ka naam Anita chai 100 gram 4 packet"; "note number 2 kilo chini" | Deliberate guard: details and items in separate turns (9) |
| Fractional/loose | "chai aadha kilo 2 packet", "chini aadha kilo wala 1 packet" | Integer packets of catalog packs only (15/OD-A) |
| Quantity-first wali form | "do packet chini ek kilo wali" | Word order variants beyond the supported patterns reject safely |

Zero cases in the battery mutated a draft wrongly. Every failure above is
an explicit no-change reply, which is the safe failure mode — but each one
costs the shopkeeper a screen touch, so hands-free completion is partial.

## Implemented 12 Dec (this probe)

1. **Bare save** (`engine.js`): save-phrases whose every word is a save word
   now save without requiring "draft/order" — "save karo", "save kar do",
   "save please". Empty-draft and readback-before-save gates unchanged;
   mixed save+item still never saves in the same turn.
2. **Relative clarification** (`engine.js`): "chhoti wali" → smallest
   pending pack, "badi wali" → largest, only when no numeric pack was also
   spoken (numeric answers keep priority via the existing match logic).
3. **Voice navigation** (`voice-errors.js` `voiceNavigation()` + `app.js`
   `handle()`): stop-reply (works mid-playback), customer/restock mode,
   new customer order. Non-destructive only.
4. **Note "karo" strip** (`customer-orders.js`): "note karo kal subah…"
   stores "kal subah…" not "karo kal subah…".

Each with failing-first tests (suite 153 → 173 across the day's batches).

## Discussed, not implemented (needs design/decision)

- **Delete/undo by voice.** Button delete is immediate with a 10 s
  in-memory undo (43); a voice "delete karo" could reuse that exact path,
  but ASR mishearing a save/other phrase into a delete is the scary
  direction. Proposal if built: voice delete only in customer mode, only
  for the selected order, spoken reply names the order being deleted, and
  the existing 10 s undo stays the recovery. Owner call (new OD).
- **Multi-product utterances + delta/remove operations (T19/125).** The
  atomicity rule (one item per turn, clarify don't guess) is what makes
  failures safe; extending it means clause-splitting with per-clause
  clarification — a real engine project gated on T4/T5 evidence (OD-H),
  not a wordlist tweak.
- **Hands-free confirmation for save.** Readback-before-save is the trust
  boundary; today confirmation is the heard reply playing (or review
  button when speech fails). A spoken "haan, save karo" after a failed
  readback would weaken exactly the protection finding 7 built — propose
  keeping on-screen review for unplayed readbacks.
- **ASR-side risk of bare "save":** a misheard short utterance landing on
  the exact save-word set is possible in theory; impact is bounded —
  save only persists the already-reviewed draft rows on this device,
  sends nothing, and needsReadback still blocks save after any change
  until heard/reviewed.

## Bottom line

Hands-free now covers the happy path end-to-end by voice: add → clarify
(numeric or relative) → correct exact → save (bare or full phrase) →
switch mode / new customer / note / name in separate turns → stop a reply.
Rejections stay safe but touch-demanding for multi-product, delta,
negation, voice-remove, and fractional quantities. Those are T19/OD-H
scope, sequenced behind the human benchmark (T4) evidence.
