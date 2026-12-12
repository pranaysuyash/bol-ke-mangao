# Voice UX/CX exploration — 12 December 2026 (round 2)

Owner decisions recorded this round: **OD-J — delete-by-voice stays OFF.**
Delete and undo remain button-only (immediate delete + 10 s undo, finding
43). Rationale accepted: destructive verbs are the worst ASR
false-positive direction, and no human session has asked for voice delete.
Revisit only on T5 field evidence. Tests pin this: `voiceNavigation`
returns null for "delete karo" / "undo karo".

## External patterns consulted (web research, 12 Dec 2026)

- **Ear + eye rule:** speak the one critical summary sentence while the
  full detail stays on screen (OriginuX voice-first India guide). Already
  the app's pattern: spoken reply + visible draft, provider line visible.
- **One-breath commands, slot-fill don't guess:** keep turns short; ask
  for the missing slot (pack/quantity) instead of guessing — the engine's
  clarification design. Weak/implicit confirmation for low-stakes adds,
  explicit review for irreversible/save actions (multiple VUI guides,
  Amazon/Google-derived).
- **Hands-free completeness includes navigation**, not just dictation:
  mode switch, repeat, help, stop — the gaps round 1 found.
- **Audio cues (earcons)** for listening-started/stopped/error are
  commonly recommended; not implemented here (proposal below) — the app
  already makes Listening the loudest visual state (Council 1), and an
  added chime must be tested for counter-noise audibility first.

## Round-2 probe (36-case battery + 18 new phrases, live engine)

Already worked: "ek kilo chini" (→ asks quantity), "chai 100 gram 4"
(no packet word), "1 packet chai 100 gram", "sau wala chai 4 packet".
Safely rejected before this round's fixes: "list sunao", "phir se sunao",
"kya bolu", "madad karo", "theek hai save karo", "bhaiya/arre suno …"
openers, "bada wala chai 2 packet" (no pack to resolve → asks pack size,
correct), greetings. Zero wrong mutations in all probes.

## Implemented this round (failing-first tests; suite 173 → 178)

1. **Read-draft by voice** (`engine.js`): "list sunao", "draft sunao",
   "order dikhao", "kya hai isme" speak the current draft rows, change
   nothing, and (via the app's normal reply settlement) count as hearing
   the readback. Empty draft says khaali.
2. **Discourse openers as fillers**: "bhaiya" and "suno" stripped like
   "arre/yaar" — "bhaiya suno chai …" now orders correctly.
3. **"theek hai save karo"** saves: confirmation words joined the
   save-word set; the earlier haan-block no longer pre-empts it.
4. **Repeat by voice** (`voiceNavigation` → `repeat-reply`, app-layer):
   "phir se sunao" / "dobara|dubara bolo" replays the last reply text.
5. **Help by voice** (`voiceNavigation` → `help`): "kya bolu" / "madad
   karo" opens the voice-help disclosure and speaks three starter phrases.
6. **Select customer by name** (`voiceCustomerSelect`, app-layer):
   "Ravi ka order dikhao" or the bare unique name "Ravi" opens that
   customer's sheet; duplicates/unknowns fall through untouched, and
   naming ("customer ka naam X") never selects.

## Proposals (documented, not implemented)

| Proposal | Why | Gate |
| --- | --- | --- |
| Listening/stopped earcons (short tones via WebAudio) | Eyes-free state confirmation at a noisy counter | Needs audibility test in noise (T4/T5); risk of annoyance |
| Partial transcript preview while recording | "Did it hear me?" anxiety (finding 117) | Browser-path interim only, preview never binds draft |
| Spoken list browsing for customer orders ("kaun se order hain?" → names) | Eyes-free customer switching beyond select-by-name | Design: cap spoken list length (memory), confirm on select |
| "Save karo" confirmation echo with row count | Implicit confirmation strength | Already: save reply + badge; revisit after T5 wording evidence |
| Multi-item / delta / voice-remove grammar (T19, finding 125) | Completion, not just safety | OD-H + T4/T5 evidence; clause-atomic design |

## Bottom line

The counter flow is now voice-complete for the happy path including
navigation, repeat, help, read-back on request, and customer selection —
with destructive actions deliberately button-only per OD-J. Remaining
hands-free gaps are the grammar extensions of T19 and the perceptual
items (earcons, partials) that need noisy-counter evidence before they
earn their complexity.
