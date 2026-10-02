# Proposal

## Why

The 2026-10 critique (`docs/critique/00-cross-cutting.md`, §A–E) traced most P0/P1 findings to five platform-level root causes:
1. Every role is hard-wired to `user-0`.
2. Writes go straight into module-level mock arrays that the UI can't observe.
3. Search and filter indexes are built once at load.
4. No action ever produces a notification.
5. Several numbers are invented (the registration ramp, trust "connect" revealing zeros).

`docs/Product Idea.md` and `docs/Features.md` promise one *connected* platform across four personas. Today that connection is invisible. Per Mitul's framing (Decision Log, 2026-10), Hyfe is a frontend-first real app: the mock replaces the backend, not the behavior. This change builds the platform layer every later wave depends on.

## What Changes

- **Pinned personas:** one hand-written persona per role, applied after seed generation without `rng()`.
  - Student (participant + organizer): a first-time organizer in a tier-3 city (Aligarh) running their first event, with registration open. Mitul: organizer mode exists so someone in a tier-3-or-below city can take the initiative.
  - Recruiter.
  - Investor.
- **Viewer identity:** `useViewer()` resolves the acting user and profile for the active role. It replaces every hard-coded `DEMO_VIEWER_ID`, the `demoX` reads in pages, and `lib/current-investor.ts`. The stored role is validated.
- **One data layer:** a single Zustand store in `src/lib/db/`, using `immer` for nested updates, holds every mutable entity. Actions are the only write path. The existing stores fold into it.
- **Persistence:** the store persists to localStorage under a schema version. A version mismatch reseeds. A `resetData()` action reseeds on demand (Mitul's call).
- **Loading seam:** `useResource()` gives first-load `isLoading` with a short simulated latency. That makes skeleton states genuine and is the seam a real API would plug into.
- **Notifications emitter:** `notify()` is called inside every cross-persona action. Notifications are filtered to the viewer.
- **Shared rules and helpers:**
  - Team rules: events gain `teamSize { min, max }`, default 2–5. A team is complete at `min` and can't exceed `max` (Mitul's call). `ParticipantProfile.currentTeamId` is removed; membership is always derived per event.
  - Event status derived from dates: `upcoming → registration-open → registration-closed (new) → live → judging → past` (Mitul's call to add "registration-closed").
  - `formatDate` / `formatINR` / `statusLabel`.
  - One `resolveTokens`.
  - A safe clipboard helper.
- **Honest seed data:**
  - `registeredAt` per registration.
  - Trust breakdowns seeded for every source, with `connected` gating their visibility and the overall score computed by a documented formula.
  - Submissions move into the data model with varied, realistic content.

## Capabilities

### New Capabilities
- `common/platform-foundations`: viewer identity, the data layer and persistence, the notifications emitter, team rules, derived event status, and the shared formatting, token and clipboard helpers.

### Modified Capabilities
None at the requirement level. Page behavior specs are updated in their own waves. This change keeps every page's behavior equivalent while moving it onto the new layer.

## Impact

- **New:**
  - `src/lib/db/` (store, actions, selectors)
  - `src/lib/viewer.ts`
  - `src/lib/rules/{team,event-status,trust}.ts`
  - `src/lib/format.ts`, `src/lib/tokens.ts`, `src/lib/clipboard.ts`
  - `src/lib/mock-data/personas.ts`
- **Changed:**
  - `types.ts`, `generate.ts`, `index.ts`
  - every page and lib that imported mock arrays (about 60 files)
  - the existing stores: invites, notifications, investments, judging, interview requests, shortlist, playbook
  - `session.tsx`
- **New dependency:** `immer`. Around 40 nested updates across events, teams and profiles read clearly as drafts. Hand-written spread chains would be long and error-prone.
