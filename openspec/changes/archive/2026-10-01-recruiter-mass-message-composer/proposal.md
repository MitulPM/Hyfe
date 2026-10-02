# Proposal

## Why

`docs/Page Specs - Recruiter.md` ("Mass-message composer") names this a Secondary feature: send one template message to an entire filtered cohort from the Talent Directory. It currently only exists as a router `stub()` at `/recruiter/talent/message`. This change specifies the mocked-send behavior precisely, per the project's frontend-only scope (`docs/Product Idea.md`) — there is no real delivery mechanism.

## What Changes

- New page `/recruiter/talent/message` showing the recipient count and list derived from the same filter query string the Talent Directory (`recruiter/talent-directory`) uses, a message body with `{name}` placeholder support, and a preview.
- A mocked "send" action that confirms via toast — explicitly not a real message delivery.

## Capabilities

### New Capabilities
- `recruiter/mass-message-composer`: re-deriving the filtered cohort from the URL, the placeholder-preview mechanic, and the mocked send confirmation.

### Modified Capabilities
(none)

## Impact

- New file: `src/pages/RecruiterMassMessageComposer.tsx`.
- Router: `src/router.tsx` — replace the `/recruiter/talent/message` stub.
- Depends on `recruiter/talent-directory`'s `filterTalent` function and URL query-string filter shape (see that change's design.md) — this change does not redefine filtering, only re-runs it.
- No new dependencies.
