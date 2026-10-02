# common/platform-foundations

## Purpose

The platform layer every page builds on: who the viewer is, where data lives and how it changes, how people hear about each other's actions, and the shared rules for teams, event status and trust.

## Requirements

### Requirement: Viewer identity per role
The app SHALL resolve the acting user from the active role through a single `useViewer()` source. Participant and organizer modes resolve to the same pinned student. Recruiter and investor modes each resolve to their pinned persona, or to the investor created through QR signup. No page SHALL hard-code a viewer id.

#### Scenario: Header identity follows the role
- **WHEN** the active role is recruiter
- **THEN** the header avatar, name and unread count belong to the pinned recruiter, not to the student

#### Scenario: Invalid stored role
- **WHEN** localStorage holds a role value that isn't one of the four roles
- **THEN** the session treats it as no role and the shell redirects to `/start`

### Requirement: Single data layer with persistence
Every mutable entity SHALL live in one store, and the only way to change it SHALL be through the store's actions. The store SHALL persist to localStorage under a schema version. A persisted snapshot with a different version SHALL be replaced by a fresh seed. Settings SHALL expose a reset that reseeds.

#### Scenario: State survives reload
- **WHEN** the organizer posts a broadcast and the page is reloaded
- **THEN** the broadcast is still in the event's feed

#### Scenario: Created data is searchable
- **WHEN** an event is created in the session
- **THEN** it appears in search, the command palette and investor discovery without a reload

### Requirement: Cross-persona notifications
Each action that affects another user SHALL create a notification for that user, with a message and a deep link, within the same update. This covers: team invite sent, accepted or declined; broadcast posted (registrants); auto-grouped or assigned (members); leaderboard published (team members); sponsorship interest (organizer); sponsorship accepted or declined (investor); interview requested (participant); interview answered (recruiter). The notifications list and unread count SHALL show only the viewer's notifications.

#### Scenario: Interest reaches the organizer
- **WHEN** an investor expresses interest in an event's tier
- **THEN** that event's organizer has a new unread notification linking to the event's sponsors page

### Requirement: Team rules and per-event membership
Each event SHALL carry `teamSize { min, max }`, defaulting to 2–5. A team SHALL be `complete` once its member count reaches `min`. No action SHALL add a member beyond `max`, or add a participant to a second team at the same event. Team membership SHALL always be derived from that event's Team records. No global current-team pointer SHALL exist.

#### Scenario: Full team
- **WHEN** an invite is accepted for a team already at `max`
- **THEN** the member is not added and the action reports the team is full

### Requirement: Event status derived from dates
Event status SHALL be derived from the event's dates and judging state:

| Status | When |
|---|---|
| upcoming | before `regOpen` |
| registration-open | until `regDeadline` |
| registration-closed | until `start` |
| live | until `end` |
| judging | after `end`, until the leaderboard is published or 14 days pass |
| past | after that |

Status SHALL be recomputed on load, on date edits, on publish, and periodically.

#### Scenario: Closed window
- **WHEN** the current time is between an event's `regDeadline` and `start`
- **THEN** its status is `registration-closed` and Register is unavailable

### Requirement: Derived trust score
A participant's overall trust score SHALL be computed from their breakdown with the documented weights (GitHub 45, LinkedIn 25, hackathon history 30, each capped and normalised). It SHALL be 0 when no source is connected. Connecting a source SHALL reveal that source's seeded values and recompute the score.

#### Scenario: Connect reveals real values
- **WHEN** a participant with GitHub unconnected connects GitHub
- **THEN** non-zero repos, contributions and stars appear, and the overall score increases
