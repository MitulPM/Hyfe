# Design

## Context

See `proposal.md` - Why. `docs/Data Model.md`'s `investments` array is currently a static, module-level seeded array (`src/lib/mock-data/generate.ts`) — fine for read-only display, but this change needs to *create* a new `Investment` record at runtime from user interaction, which a plain imported const array cannot do reactively across the rest of the app (other pages like `investor-investment-tracking-dashboard` and `investor-portfolio-view` need to see the new record without a page reload).

`openspec/changes/participant-team-matching/design.md` already established the precedent for this exact problem on the participant side: a small Zustand store for session-local, cross-page-visible user actions (there: pending invites). This change follows the same precedent rather than inventing a second pattern.

## Goals / Non-Goals

- Goal: investor-created `Investment` records are visible from any route without prop-drilling or a page reload.
- Goal: reuse one consistent pattern for "user-generated session state," not a bespoke store per feature.
- Non-goal: persistence across a hard refresh (consistent with `docs/Product Idea.md`'s frontend-only scope and the precedent in `participant-team-matching/design.md`).

## Decisions

**Add a `useInvestmentsStore` Zustand store**, seeded from the existing static `investments` array on first read, exposing `investments`, `expressInterest(eventId, tier)`, and `getInvestmentForEvent(eventId)`. Later investor changes (`investment-tracking-dashboard`, `roi-report`, `portfolio-view`) read from this store instead of the static array directly, so a newly expressed interest is immediately visible everywhere.
- *Alternative considered*: a generic single "session mutations" store covering invites, investments, and any future user-generated writes in one place. Rejected for now — premature generalization before a second concrete need (beyond invites) existed to shape the right abstraction; revisit if a third such store is about to be added.

**One `Investment` per investor per event, enforced in the store action.** `expressInterest` checks `getInvestmentForEvent` first: creates if none exists, updates `tier`/`amountMock` in place if one exists with `status: "interested"`, and is a no-op (returns the existing record) if `status: "confirmed"`. This keeps the "no second record" rule (spec.md) in one place rather than re-implemented per caller.

## Risks / Trade-offs

- [Risk] Two Zustand stores (pending-invites, investments) with similar shapes could drift in convention. → Mitigation: both follow the same minimal-API pattern (one state array, one or two named actions, no persistence) — documented here and in `participant-team-matching/design.md` so future stores follow the same shape.

## Migration Plan

N/A — new store, new page; the static `investments` seed array becomes the store's initial state rather than being removed.
