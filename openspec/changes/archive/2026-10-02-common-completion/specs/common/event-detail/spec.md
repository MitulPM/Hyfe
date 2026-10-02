# Spec Delta

## MODIFIED Requirements

### Requirement: Role-aware action bar
The page SHALL show a sticky action bar whose contents depend on the viewer's active role and relationship to the event:
- **No active session** (reached from the Landing page): a "Sign in to register, sponsor, or judge" bar with an "Enter Hyfe" action, and a read-only view.
- **`activeRole: "participant"`:**
  - "View my team" when on a team for this event.
  - "Find teammates" when registered but not on a team.
  - "Register" when registration is open.
  - Otherwise a disabled state explaining when registration opens, or that it's closed.
- **`activeRole: "organizer"` and the viewer owns the event:** "Manage event". Not shown on other organizers' events.
- **`activeRole: "recruiter"`:** "View leaderboard" only once the event is in judging or past. "Judge this event" while the event is live or judging.
- **`activeRole: "investor"`:** one action, "View sponsorship tiers".

#### Scenario: Organizer viewing someone else's event
- **WHEN** the active role is "organizer" and `Event.organizerId` does not match the viewer's id
- **THEN** the action bar SHALL NOT show "Manage event"

#### Scenario: Recruiter viewing an upcoming event
- **WHEN** the active role is "recruiter" and the event's `status` is `"upcoming"` or `"registration-open"`
- **THEN** the action bar SHALL show neither "View leaderboard" nor "Judge this event"

#### Scenario: Registering
- **WHEN** a participant registers
- **THEN** a confirmation appears and the action becomes "Find teammates"

## ADDED Requirements

### Requirement: Dates, sponsors and audience
The page SHALL show the event's start and end dates and a timeline (registration opens, registration closes, kickoff, ends), with past steps de-emphasized. Confirmed sponsors SHALL show with their logo and tier. For investors, the page SHALL show an audience section derived from registrations:
- builders registered
- the share from tier-3+ cities
- the top skills
- the organizer's past events

#### Scenario: Investor sizing an event
- **WHEN** an investor opens an event with registrants
- **THEN** they see how many builders are registered and what share come from tier-3+ cities
