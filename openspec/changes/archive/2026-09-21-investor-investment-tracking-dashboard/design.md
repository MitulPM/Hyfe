# Design

## Context

See `proposal.md` - Why and `docs/Decision Log.md`'s entry on investor expense-tracking. The risk this design exists to manage is not technical — it's that "build a spend ledger" quietly drifts into implying real fraud prevention during implementation if the honest framing lives only in this planning doc and not in the shipped UI.

## Goals / Non-Goals

- Goal: make the "not audited" disclosure a first-class, testable requirement (see spec.md) rather than a comment, so it can't be silently dropped.
- Non-goal: any real backend verification, receipts upload, or escrow logic — explicitly out of scope per `docs/Product Idea.md`.

## Decisions

**Milestone visualization uses `recharts`, not a hand-rolled SVG timeline.** `docs/Tech Stack.md` already lists `recharts` for exactly this kind of stat/progress visualization (organizer dashboard, ROI charts); a simple horizontal stepped/progress bar keyed by `milestoneReached` count fits `recharts`' existing usage pattern elsewhere in the app rather than introducing a one-off custom component.

**The disclosure copy is a persistent UI element (e.g. a bordered callout near the top of the page), not a dismissible banner or tooltip.** A dismissible or hover-only disclosure could be missed or closed and never seen again; per the spec's scenario, the framing must be visible on every render.

## Risks / Trade-offs

- [Risk] A future page (e.g. an organizer-facing view of the same investment) copies this ledger UI without carrying the disclosure requirement. → Mitigation: this spec's requirement is scoped to this capability; if a future change reuses this UI elsewhere, note the same requirement must travel with it.

## Migration Plan

N/A — new page.
