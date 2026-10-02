# participant/event-broadcast-viewer

## Purpose

Renders an event's organizer-authored broadcast feed for a participant, replacing scattered WhatsApp/Discord coordination per `docs/Problem Statement.md`.

## Requirements

### Requirement: Typed item rendering
The system SHALL render each `BroadcastItem` for the event according to its `type`: `"text"` as plain content; `"template"` with every `{placeholder}` token in `content` resolved against the viewer's own data (e.g., `{name}` → viewer's name) before display, never showing a raw unresolved token; `"doc"`/`"photo"` with `attachmentUrl` rendered as a preview/link; `"group"` per `participant/my-team`'s YOUR GROUP requirement; `"timer"` as a live-updating countdown to `timerEndsAt`.

#### Scenario: Template placeholder resolved
- **WHEN** a `BroadcastItem` has `type: "template"` and `content` containing `"Hey {name}, Round 1 starts in {hours} hours"`
- **THEN** the rendered card SHALL show the viewer's actual name in place of `{name}`, never the literal string `{name}`

#### Scenario: Timer counts down live
- **WHEN** a `BroadcastItem` has `type: "timer"` and a future `timerEndsAt`
- **THEN** the displayed remaining time SHALL update at least once per minute while the page is open, and show an "ended" state once `timerEndsAt` has passed

### Requirement: Reverse-chronological order
The system SHALL order `BroadcastItem`s newest-first by `createdAt`.

#### Scenario: Empty feed
- **WHEN** an event has no `BroadcastItem`s yet
- **THEN** the page SHALL show an explicit "nothing posted yet" state, not a blank area

### Requirement: Feed page frame
The event updates page SHALL name and link the event, and SHALL explain what will appear when nothing has been posted.

#### Scenario: Empty feed
- **WHEN** an event has no broadcasts
- **THEN** the page says announcements, timers and team cards will appear here
