# What an "order" is in a kirana shop — anatomy, returns included

Exploration record, 12 December 2026. **Research only — no code changed.**
Question (owner): what does an order actually consist of — to vendors
and for customer orders — dimensions like sizes, packaging, variety,
brands; and the reverse flow we had not modeled at all: returns for
expired stock received, damaged/short deliveries, near-expiry and
non-moving stock.

Evidence tiers: **[I]** internal verified records (this repo),
**[T]** trade-press / practitioner sources (web, dated below),
**[V]** vendor/product claims (directional only). Internal records
prior to this pass model only purchase-shaped drafts (restock +
customer) — returns were absent, not rejected.

## 1. Three flows, not one

| Flow | Who → whom | Today's prototype |
| --- | --- | --- |
| **Purchase** (restock) | shop → vendor/distributor/wholesaler | ✅ restock draft |
| **Sale** (customer order) | customer → shop | ✅ customer draft (name + note + lines) |
| **Returns & claims** | shop ⇄ distributor; customer → shop | ❌ unmodeled |

The channel above the shop **[T]**: company → C&F agent → super
stockist → distributor (beat salesman) → kirana, with wholesalers and
cash-and-carry/e-B2B feeding the millions of kiranas no beat reaches.
The shop faces different suppliers with different order shapes:

- **Branded-FMCG distributor beat** — salesman visits on a fixed beat
  day; order is written at the counter, billed on the spot or
  delivered within ~48 h [I: Market Round 2; T: distributor terms
  guides]. Metrics of the visit: *bill cut* (any purchase) and
  *lines per call* (distinct SKUs) [T].
- **Staples wholesaler / mandi** — loose-by-weight bulk (atta, rice,
  pulses, sugar): the restock unit can be a 25 kg bag broken loose at
  retail [I]. Variety matters here (arhar vs masoor, basmati vs
  ordinary rice) more than brand.
- **Daily perishables** (milk, bread, eggs) — separate daily list,
  excluded from our catalog by design [I].
- **Cash-and-carry / e-B2B apps** (Udaan, JioMart Partner) [T] — same
  basket, app-mediated; WhatsApp voice notes and handwritten-list
  photos remain the dominant ordering channel for most kiranas [T].

## 2. Anatomy of an order line (vendor-facing)

A line is not "item × quantity". Trade systems (Tally/DMS) model:

| Dimension | Forms it takes | Source |
| --- | --- | --- |
| Item identity | generic name, **brand** (Tata/Lipton/Parle…), **variety/flavour/variant** (cream vs glucose biscuit, sarso vs sunflower tel) | [I][T] |
| Pack size | grammage (100 g, 250 g, 1 kg), volume (500 ml, 1 L), count (tea bags) | [I] |
| Price-point identity | "₹5 wala / ₹10 wala" — identity survives grammage cuts; 53–75% of biscuit/snack volume by value is at ₹5 [I: NielsenIQ via Round 2] | [I] |
| Packaging level | piece ⇄ dozen ⇄ box ⇄ case as **compound units** ("2 box glucose 5 rs" = 96 pcs; "1 case soap 4-pack" = 18×4) — case-as-piece confusion is a named money leak [T] | [T] |
| Loose by weight | open-sack kg/g, weighed at counter; ~85–95% of sugar/atta/rice/pulses sold loose by weight class [I] | [I][T] |
| Quantity unit | pcs, kg/g (loose), litres, cases, dozen — conversions between levels | [T] |
| Scheme | free quantity ("buy 12 get 1": Actual qty vs Billed qty as separate columns), slab %, combo, display/visibility, quantity-purchase slabs over a month [T] | [T] |
| Price/rate | price level by channel (retailer/wholesaler), scheme validity dates, MRP | [T] |
| Batch + expiry | batch number, MFG/expiry — FEFO (first-expiry-first-out) rotation; recorded at purchase entry [T] | [T] |
| Supplier context | distributor/company, salesman, beat day, credit limit + outstanding (orders blocked over limit), payment days | [T] |
| Delivery terms | ready stock vs 48 h, partial delivery (part today, rest later) | [T] |

Spoken form mirrors this: *"Parle G 5 rs 2 box"*, *"Surf 1kg 6"*,
*"2 dabbe atta 5 kilo"* — brand + price-point + case quantities are
normal speech, not edge cases [T].

## 3. Anatomy of a customer order

Different shape again [T][I]:

- **Line forms:** loose by weight (half kilo dal, 250 g sugar),
  count ("2 packet", "ek kilo ka packet"), brand-specific asks
  ("Tata wala dena"), variety ("hara wala namkeen"), and
  **substitution tolerance** ("na mile to dusra de dena" — if not
  available give another).
- **Whole-order:** customer (name/phone for regulars), pickup vs
  home delivery by the shop's own person, minimum order, delivery
  slot, payment mode — cash/UPI/**udhaar (khata credit)** with a
  running per-customer balance and limit.
- **Status semantics:** a customer order is a *request* until packed;
  billing happens at handover ("bill at the door") because items go
  out of stock and customers add/refuse lines mid-packing [T].
- **Repeat demand:** "usual"/last-order repeats; unfulfilled asks
  ("do you have…?") are waiting-demand signals shops currently lose
  [T]. Our noted rows are exactly this shape [I].
- **Evening-peak reality** [I]: customer capture happens between
  bills, interrupted, spoken names aloud — interruptions strand
  pendings (already a recorded risk).

## 4. Returns & claims — the reverse flow we missed

Returns run **both** directions and are a normal, recurring part of
the week, not exceptions. No law gives a retailer a right to return;
everything rides on the distributor's written policy, dispute by
dispute [T]. Taxonomy [T]:

| Type | Trigger | Settlement | Evidence demanded |
| --- | --- | --- | --- |
| Transit damage | crushed/leaking cartons at delivery | replacement or credit, if noted on the delivery slip *before signing* | count + photo with invoice, 24–48 h windows in policies |
| Short supply | invoiced > delivered | credit on next invoice | delivery count, slip note |
| Wrong SKU delivered | picking error | swap/credit | invoice vs goods check |
| Manufacturing defect | genuine product fault | replacement via distributor → company | pack + batch photo |
| Near-expiry exchange | stock weeks from date, shelf full | swap for fast mover, distributor discretion — ask ≥8 weeks out, never last-week | invoice + batch; terms are theirs |
| Expired unsold (L&D) | crossed date unsold | credit note or replacement under policy caps (some agreements cap damage/expiry claims, e.g. 0.5%) [T]; destruction certificates at distributor level | batch/expiry photos, physical stock |
| Unsold / non-moving / scheme stock that didn't sell | 90 days no sale = watch, 180 = act; scheme freebies that never move | return/swap request → discount early (60 days out costs a little, 10 days costs everything) → bundle → sell to nearby shops/caterers → write off (ITC reversal on written-off expired goods) [T] | sales memory, dates |
| Customer returns | expired/damaged/wrong item sold | goodwill replacement/credit at counter; shop then claims upstream | bill, pack |

Hard rules that shape product behavior [T]: never sell after expiry
(seller liable, Food Safety Act s.27(3)); never relabel/re-date or mix
expired stock into loose bins (FSSAI enforcement, Jul 2026 drive);
FEFO rotation and near-expiry shelves are weekly routines, and
"return early, in writing, with batch + invoice" is the whole game.

The claim ladder matters for expectations [T]: retailer claims from
its **distributor** (who billed it), distributor claims upward with
secondary-sales evidence; settlement is usually a credit note on the
next invoice, not cash.

## 5. What this means for our draft model

Current row: `{id, name, pack, unit, quantity}` + loose/noted kinds
[I]. Against §2–§4, the gaps, in the order a shopkeeper would hit them:

1. **Direction/kind is missing.** Every line is a purchase. A return
   spoken today ("yeh wapas karna hai") has nowhere to go — and must
   never be confused with draft-row removal ("hata do" edits the
   draft; *return* moves goods back). Naming must disambiguate.
2. **Case/box compound quantities missing.** "2 box" / "1 case" are
   how beat orders are actually spoken for biscuits/soap/detergent.
3. **Scheme/free quantity missing.** "12 liya, 1 free mila" is a
   stock fact the shopkeeper will want recorded.
4. **Batch/expiry missing** — the key to every return type above.
5. **Customer-order depth missing:** substitution tolerance,
   khata/credit posting, delivery/pickup — today only name+note.
6. **Supplier/beat context missing:** single fictional supplier;
   real drafts split by distributor (per-supplier lists [I]).

Staged proposal (not implemented; scope decision needed):

- **Phase A (smallest honest step):** order-kind switch —
  Buy / Sell / Return — with return lines carrying
  `{reason: damaged|short|near-expiry|expired|unsold|wrong-sku,
  batch?, expiry?}` and the same review/save gates. Spoken forms:
  "yeh wala wapas karna hai", "do dabbe toote hue aaye the".
- **Phase B:** case/box compound-unit quantities (conversion data
  per SKU, like pack sizes today).
- **Phase C:** scheme annotation (free-qty line) and khata posting
  for customer orders (needs ledger design + privacy review; names
  are already the sensitive field).
- Explicit non-goals: billing/GST, payments, DMS/distributor
  integration — same boundary as today's copy-out hand-off [I].

## 6. Open questions for T23 (validate before building Phase A)

1. Per supplier: is the returns/expiry policy written anywhere we
   could capture (message/order form)? Near-expiry ask window
   actually practiced?
2. How are case/box orders spoken today ("dabba", "peti", "case")?
3. Scheme stock that didn't sell last quarter — what did the shop do?
4. Customer returns at the counter: frequency, wording, goodwill
   limits? Udhaar settlement habits and words ("khata mein likh do")?
5. Substitution tolerance phrasing ("na mile to…") — how common,
   and does the shopkeeper want it recorded or verbal only?

## Sources

Internal: Market Council Round 2 basket/usage record
(`docs/reviews/research-market-councils-2026-12-12.md` §B2),
`docs/SHOPKEEPER_PERSPECTIVE.md`, backlog §2.14–2.16, §26.x.
Trade/web (Dec 2026): OrderDak Tally FMCG order-taking guide;
Kreon/AxisIQ/GM¹X/Milaan distributor-software scheme/beat docs;
The Saral kirana library (returns to distributor; unsold scheme
stock; expiry reduction); Kirana Club returns & distributor terms;
RebateLedger channel-claims map; Business Standard (AICPDF expiry
collection letter, Jun 2025); LogicERP/MyKiranaBuddy dead-stock
guides; OrderEasy/VyaparBot/Nivasik/Invoay customer-order & khata
docs. Vendor figures are labeled directional where used.

## 7. Discussion record (owner ↔ agent, 12 Dec 2026)

Sequence, recorded because it changed the work:

1. Owner: "lets sit and think what an order could constitute — both
   to a vendor or vendors and for customer orders, explore and
   document, could be sizes, packaging, variety, brands, etc
   included, also i think we havent explored the return orders like
   the shop received expired items, or something that didnt sell, or
   expiring soon and non moving and so on as well... thorough
   research and documented first". This document (§§1–6 above) is
   that research, written before any return-flow build.
2. Immediately before this, the owner challenged brand handling:
   spoken brands (tata/lipton) were being stripped and discarded
   ("do they record the brand?" → "why would a shopkeeper not record
   a brand? dont they purchase branded products? dont they order to
   the beats from companies?"). Finding 166's option (a) premise —
   "brand detail is optional noise" — was agent-made in the parallel
   session and is **superseded by owner correction**: brand/variety
   are recorded intent (beat orders are brand-SKU orders). Seeded
   brand lines + variant-aware stripping landed same-day (§26.7–26.9
   backlog), and §2 above treats brand as a first-class line
   dimension for the same reason.
3. Owner then directed: document this discussion first, then run the
   comprehensive findings-discovery + execution directives. The
   reconciled inventory and phased plan are in
   `docs/research/findings-reconciliation-2026-12-12.md`; the build
   that follows from it (Phase A returns) is tracked there as T40.
4. Standing owner constraints carried into all of the above: no
   speaker-scheduling reminders until after the hackathon; GitHub /
   freeze items excluded from the product-gaps batch (separate
   authorization); delete-by-voice of *saved data* stays button-only
   (OD-J) — draft-row removal by voice is a different, reversible act.
