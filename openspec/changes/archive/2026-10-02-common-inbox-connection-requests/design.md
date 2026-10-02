# Design

## Context

See `proposal.md` - Why. `InterviewRequest[]` and `Investment[]` are currently static seed arrays in `src/lib/mock-data`, with no mutation mechanism — same starting point `participant-team-matching`'s invites and `common-notifications-center`'s read-state faced.

## Goals / Non-Goals

- Goal: reuse the established Zustand-store-for-session-mutable-state pattern rather than inventing a third variant.
- Non-goal: a real two-way messaging system — per the proposal and the existing page spec, this stays request/accept/decline, one context view per thread.

## Decisions

**A single `src/lib/connections-store.ts` Zustand store owns both `InterviewRequest` and `Investment` status mutations**, seeded from the existing arrays, exposing `respondToInterview(id, status)` and `respondToInvestment(id, status)`. One store for both record types (not two) because they're read together on this one page and conceptually are "the same kind of thing" (a pending cross-persona connection awaiting a yes/no) — splitting them would mean this page reads two stores for one list.
- *Alternative considered*: two separate stores mirroring the two entity types exactly. Rejected — this page is the only current consumer of both, and future role-specific pages (recruiter interview-requests, organizer sponsor-matching) each only need one side of it, which a single store with two clearly-named action functions still serves without friction.

## Risks / Trade-offs

- [Risk] Future changes (recruiter-interview-requests, organizer-sponsor-investor-matching) need to know this store exists and read/write through it rather than the raw seed arrays, or status changes won't be consistent across pages. → Mitigation: this is called out explicitly in this design doc and should be referenced by name (`connections-store.ts`) in those changes' own proposals/designs when they're written.
