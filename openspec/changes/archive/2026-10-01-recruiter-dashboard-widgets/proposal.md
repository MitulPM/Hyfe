# Proposal

## Why

`docs/Page Specs - Common.md` ("Home / dashboard shell") specifies recruiter-role widgets: "new top performers this week, saved search hits." The existing `RecruiterDashboard` function in `src/pages/Dashboard.tsx` already renders a version of this, but its "Top performers this week" card is not actually filtered by recency — it just shows the overall top 5 by trust score, every time, regardless of when they earned it. This change tightens that into a precisely-defined, correctly-computed widget rather than a label that doesn't match its own behavior — directly the "no fluff" precision this project's docs/CLAUDE.md now calls for.

## What Changes

- Redefine "Top performers this week" to mean: candidates whose most recent `pastHackathons` entry resolves to an `Event` whose `dates.end` falls within the last 7 days (relative to "now"), ranked by `trustScore.overallScore`. If that set is empty, fall back to the 5 highest-trust-score candidates overall with a label that reflects the fallback (not a false "this week" claim).
- "Saved searches" card stays as a count/list of `RecruiterProfile.savedSearches`, unchanged in behavior, but specified precisely (currently no saved-search *creation* flow exists anywhere in the app, so this card is necessarily always showing the seeded/empty state — noted explicitly rather than left implicit).

## Capabilities

### New Capabilities
- `recruiter/dashboard-widgets`: the recruiter-specific widget content rendered inside the shared dashboard shell (`common/dashboard-shell`, a separate capability) — top-performers recency logic and the saved-searches display.

### Modified Capabilities
(none)

## Impact

- Modifies `src/pages/Dashboard.tsx`'s existing `RecruiterDashboard` function — not a new page, a correction to existing widget logic.
- No schema changes, no new dependencies.
