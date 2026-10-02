# Spec Delta

## Purpose

The shared event page every role lands on, showing event details and a role-aware action bar so one page serves four very different next-actions.

## ADDED Requirements

### Requirement: Event content
The page SHALL render, for the `Event` matching the `:id` route param: cover image, title, theme, dates (`regDeadline`, `start`, `end`), `mode`/`city`, `registeredCount`/`capacity`, description, rules, `prizes`, and `sponsors` (logo + tier).

#### Scenario: Unknown event id
- **WHEN** the `:id` route param does not match any seeded `Event`
- **THEN** the page SHALL show a "not found" state rather than rendering blank/undefined fields

### Requirement: Role-aware action bar
The page SHALL show a sticky action bar whose contents depend on the viewer's active role and relationship to the event:
- No active session (reached from the logged-out Landing page): no action buttons, read-only view.
- `activeRole: "participant"`: "Register" if not yet registered for the event, or "View my team" if already on a team for this event.
- `activeRole: "organizer"` AND the viewer owns the event (`Event.organizerId` matches the demo viewer's id): "Manage event" (→ the organizer dashboard for this event).
- `activeRole: "organizer"` but does NOT own the event: same read-only view as a non-owner, no manage action.
- `activeRole: "recruiter"`: "View leaderboard" and, only when the event's `status` is `"judging"` or `"live"`, "Judge this event".
- `activeRole: "investor"`: "View sponsorship tiers" and "Express interest".

#### Scenario: Organizer viewing someone else's event
- **WHEN** the active role is "organizer" and `Event.organizerId` does not match the demo viewer's id
- **THEN** the action bar SHALL NOT show "Manage event"

#### Scenario: Recruiter viewing an upcoming event
- **WHEN** the active role is "recruiter" and the event's `status` is `"upcoming"` or `"registration-open"`
- **THEN** the action bar SHALL show "View leaderboard" but NOT "Judge this event"

### Requirement: Broadcast feed preview
The page SHALL show a preview of the most recent `BroadcastItem` entries for this event only when the viewer is a registered participant for this event or the owning organizer; otherwise the preview section SHALL be omitted entirely (not shown empty).

#### Scenario: Event with no broadcast items yet
- **WHEN** the viewer qualifies to see the preview but the event has zero `BroadcastItem` entries
- **THEN** the preview section SHALL show an explicit "nothing posted yet" state, not be omitted
