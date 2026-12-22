# FareHarbor study — and how Tickets Direct can get real-time availability from partners

Researched 3 Dec 2026 from FareHarbor's own pages and third-party API trackers (vendor claims, treat as such). Goal: understand FareHarbor and decide whether Tickets Direct should build "its own FareHarbor" that connects to partners' systems for **real-time availability**.

## What FareHarbor actually is

Three things in one, and it matters which one we'd be copying:

1. **A reservation system for operators (suppliers).** The tour operator runs their inventory on FareHarbor: departures, times, capacity, prices, guide manifests, waivers, check-in, payments, in-person POS ("Dock"). 23,000+ operators. This is the heavy part — a full operations platform.
2. **A Distribution Network.** It plugs a supplier's live inventory into 250–500+ OTAs, hotel desks and affiliates (the figures conflict across their pages), kept in **one place** so availability/pricing sync in real time and avoid double-booking.
3. **An External API** (the part that matters for us). Per FareHarbor's own glossary: *"select tour and activity resellers can use it to integrate live availability on their websites and create bookings in real-time."* Two reference sets exist — **Affiliates** and **Software Partners** — covering `items`, `availabilities`, `bookings`, `customers`.

Access to the External API is **partner-gated**: you email FareHarbor partnerships, get approved as an Affiliate or Software Partner, and they issue **User Keys**. Crucially, **each supplier must also approve your access** before you can see their availability or book for them. Pricing is per-booking (no big upfront fee).

## The key realisation for us

Tickets Direct is a **reseller/intermediary**, not a tour operator. So there are two very different "build our own FareHarbor" readings:

- **(A) Build our own reservation platform like FareHarbor** — a full operations system for suppliers to run their tours on. **No.** That's thousands of dev-hours, and it's not our business — our suppliers already run their own systems (FareHarbor, Bókun, BookingMyTour, etc.). We'd be reinventing the wrong half.
- **(B) Build our own connector/aggregation layer** that pulls **real-time availability from partners' systems** and books into them, behind one booking flow on our site. **Yes — this is the right "own tool", and it's exactly what "connect to our partners' websites to check real-time availability" means.**

So we don't rebuild FareHarbor. We build a thin **channel/aggregator** that speaks to whatever each partner uses.

## How the connector would work (our own tool)

One normalised interface on our side — `availability(tour, date)` and `book(...)` — with a small **adapter per partner system**:

| Partner's system | How we connect |
|---|---|
| **FareHarbor** | Apply as a FareHarbor **Affiliate** → get a User Key → the supplier approves us → use the **External API** (`/items`, `/availabilities`, `/bookings`) for live availability + real-time booking, with our affiliate tag for commission. |
| **Bókun / Rezdy / TripWorks / Ventrata** | Each has a reseller/partner API or a channel feed; one adapter each. |
| **BookingMyTour** (what some of ours use) | No public API found → either request a data export/feed, or keep **request-and-confirm** for those. |
| **No API at all** | Fall back to our current **request-and-confirm** flow (deposit now, staff confirm). Nothing breaks. |

Our site stays the single storefront; the adapter decides, per tour, whether it can show **live availability + instant book** (API partners) or **request-and-confirm** (the rest). This is the honest, incremental version of FareHarbor's distribution idea, from the reseller side.

## Why this is the right call (and realistic)

- We **don't need to own inventory or build an ops platform**. We plug into the partners who already run one.
- It upgrades our booking from "placeholder availability" to **real-time** *only where a partner exposes it* — no faked availability elsewhere.
- It's **incremental**: start with the one partner whose system most of our tours sit on, add adapters over time.
- The commercial model fits: FareHarbor Affiliate keys carry an **affiliate tag** → commission tracked back to us, same as the QR/affiliate idea we noted for our offices.

## First concrete steps

1. **Find out which system each key partner uses.** Ask First Minute, Líneas Romero and the main suppliers: "Do you use FareHarbor / Bókun / Rezdy / Ventrata? Can you give us API/affiliate access?" This single answer decides everything.
2. **If any use FareHarbor:** apply at FareHarbor partnerships for **Affiliate External API** access; build the **FareHarbor adapter** first (likely the biggest slice).
3. **Build the connector interface** in our new booking backend (see the booking-database work, doc 10/this project): a `supplier_adapter` layer the checkout calls; adapters return live availability or fall back to request-and-confirm.
4. **Buy-vs-build check:** aggregators like **TourCMS, Bókun, Redeam, GetYourGuide Connectivity** already normalise many supplier APIs. If our partners cluster on 1–2 systems, direct adapters are simplest; if they're scattered across many, a ready aggregator may be cheaper than N adapters. Decide once we know step 1.

## How it ties to the booking database (Part 1, now in progress)

The booking database we're building is the foundation: it stores every booking, its status (`pending` / `confirmed` / `cancelled`) and which supplier/adapter it came from. The connector layer sits on top — for API partners it writes a real booking into their system and marks ours `confirmed` automatically; for the rest it stays `pending` until staff confirm. Same database, same e-ticket, same emails — only the "how we got availability" differs per tour.

## Sources
- FareHarbor — Activity Booking Software: https://fareharbor.com/solutions/activity-booking-software/
- FareHarbor — How it helps operators: https://marketing.fareharbor.com/blog/how-does-fareharbor-help-tour-operators/
- FareHarbor Glossary (External API definition): https://help.fareharbor.com/getting-started/glossary/
- FareHarbor — Working with External APIs: https://help.fareharbor.com/hc/en-us/articles/53778629402651-Working-with-External-APIs
- Third-party API assessment (access/keys/flow): https://supergood.ai/api-report-card/fareharbor
- External API reference (third-party trackers): https://apis.io/providers/fareharbor/
