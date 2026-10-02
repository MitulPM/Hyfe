# Design

## Context

See `proposal.md` - Why. This page is a dependency of nearly every other page's "open an event" link, so its action-bar logic needs to be a single, reusable dispatch rather than four copy-pasted conditionals scattered through the component.

## Goals / Non-Goals

- Goal: one small, readable function that maps `(activeRole, viewerRelationshipToEvent)` → the action-bar content, so future role-specific changes (organizer manage page, recruiter judging page, etc.) only need to point their button at the right route, not touch this page's branching logic.
- Non-goal: real registration/RSVP persistence. "Register" in this change writes to the same session-local pattern established elsewhere (e.g., the pending-invites store in `participant-team-matching`) or is deferred to the participant registration change if that's built separately — this page's job is to route correctly, not to own registration state.

## Decisions

**Action-bar content is computed, not scattered JSX conditionals.** A small `getEventActions(activeRole, event, viewerId): ActionBarItem[]` function returns a typed list the component maps over, rather than four separate `{activeRole === "x" && ...}` blocks inline in JSX. Keeps the role-matrix in one place and testable independent of rendering.
- *Alternative considered*: inline conditionals per role directly in the component. Rejected — harder to see the full role matrix at a glance, and harder for later changes (e.g., recruiter judging) to know where to plug in without reading the whole component.

**Ownership check uses a fixed demo viewer id, matching the rest of the app.** `Event.organizerId` is compared against the same `DEMO_VIEWER_ID = "user-0"` constant already used in `DashboardLayout.tsx` and `Notifications.tsx` — not a new concept, just reused for consistency.

## Risks / Trade-offs

- [Risk] Buttons will link to routes (`/organizer/events/:id`, `/recruiter/judging/:eventId`, `/investor/events/:id/sponsor`) that don't exist yet at the time this change is applied, since those are separate, not-yet-built changes. → Mitigation: link to the correct URL per `docs/Pages.md` regardless — React Router will 404 gracefully (or hit a stub, if the router stub for that route is still in place) until the corresponding change is applied; this is expected and not a regression to fix here.
