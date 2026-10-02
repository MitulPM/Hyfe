# Design

## Store shape
`useDb` is a Zustand store with `persist` (key `hyfe:db`, `version: 1`) and `immer`. Its state is `{ data: DbData; seededAt }` plus action functions.

`DbData` holds:
- users
- participant / organizer / recruiter / investor profiles
- events
- teams
- broadcastItems
- messageTemplates
- investments
- interviewRequests
- notifications
- judgeInvitations
- invites
- submissions
- judging `{ scores, published }`
- shortlists `Record<recruiterId, userId[]>`
- playbookDone `string[]`

The seed is `structuredClone` of the generator output, so reseeding never shares references.

## Reads
- **Components** subscribe with `useData()`, which returns `data` and re-renders on any change. Narrower selector hooks (`useEvent(id)`) are available. At this data size a whole-data subscription is cheap and avoids stale reads.
- **Pure libs** (matching, filters, signals) read `db()` (= `useDb.getState().data`) at call time. Because they're called during a render that subscribed through `useData()`, they always see current data.
- `getEvent` / `getUser` read `db()`.
- The mock-data module no longer exports the arrays, so a stale import fails to compile.

## Writes
Actions live in `src/lib/db/actions/*.ts` as plain functions using `useDb.setState(produce)`. Each cross-persona action calls `notify()` inside the same update.

## Status derivation
`deriveStatus(event, published, now)`:

| Condition | Status |
|---|---|
| now < regOpen | upcoming |
| now < regDeadline | registration-open |
| now < start | registration-closed |
| now ≤ end | live |
| after end, leaderboard published, or end more than 14 days ago | past |
| after end, otherwise | judging |

`refreshStatuses()` runs on rehydrate, after any date edit or publish, and on a 60-second interval. Because seeded dates are absolute once persisted, time passing moves events along, as it would in a real app.

## Trust formula
`computeTrustScore(breakdown)` returns 0 when no source is connected. Otherwise it's a weighted, capped sum:

| Source | Weight |
|---|---|
| GitHub | 45 |
| LinkedIn | 25 |
| Hackathon history | 30 |

Each component is normalised to a cap (repos 40, contributions 900, stars 120, endorsements 30, connections 500, participations 9, wins 4). Hackathon history counts only when at least one source is connected, so an unverified profile stays at 0.

## Viewer
`useViewer()` maps the active role to that role's viewer id. Participant and organizer share the student id; the recruiter and investor ids are pinned. The ids live in the session store, so QR signup can set the investor id. It returns `{ role, userId, user, participant?, organizer?, recruiter?, investor? }`.
