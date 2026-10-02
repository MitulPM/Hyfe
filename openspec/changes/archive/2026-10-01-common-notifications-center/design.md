# Design

## Context

See `proposal.md` - Why: local `useState` here silently desyncs from the shell's bell badge, which reads the raw seed array directly.

## Goals / Non-Goals

- Goal: one consistent answer for "how does session-local shared state work across unrelated routes" — reuse the Zustand pattern from `participant-team-matching`'s pending-invites store rather than introducing a second mechanism (e.g. lifting state into `SessionProvider`'s Context, which would grow that provider's responsibility beyond "which role am I").
- Non-goal: persisting read-state to `localStorage` — session-only, consistent with the rest of the app's mutable state.

## Decisions

**A small Zustand store (`src/lib/notifications-store.ts`) owns read-state, seeded once from `docs/Data Model.md`'s `Notification[]`.** Shape: `{ notifications: Notification[], markRead(id), markAllRead() }`, initialized from the existing seed array. `DashboardLayout` and `Notifications.tsx` both read from this store instead of the raw seed import.
- *Alternative considered*: mutate the seed array in place and force a re-render via a manual event/pub-sub. Rejected — Zustand already solves this cleanly and is already an established pattern in this codebase as of the team-matching change; introducing a bespoke pub-sub would be the "second mechanism" the Goals explicitly avoid.

## Risks / Trade-offs

- [Risk] Two independent Zustand stores (invites, notifications) is slightly more ceremony than one shared "app session" store. → Mitigation: acceptable for a portfolio-scope app — each store is small, single-purpose, and easy to read in isolation; a shared mega-store would couple unrelated concerns for no real benefit at this scale.
