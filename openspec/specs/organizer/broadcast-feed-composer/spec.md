# organizer/broadcast-feed-composer

## Purpose

Lets an organizer post to a single typed feed (text, template, doc, photo, group, timer) that replaces ad hoc WhatsApp/Discord coordination, per `docs/Decision Log.md`'s scope-cut reasoning.

## Requirements

### Requirement: Item-type selector
The composer SHALL let the organizer choose exactly one of the six `BroadcastItem.type` values (`"text" | "template" | "doc" | "photo" | "group" | "timer"`) before composing, and SHALL show only the fields relevant to that type.

#### Scenario: Switching item type clears type-specific fields
- **WHEN** the organizer has partially filled a template message and switches to timer mode
- **THEN** the system SHALL clear the template-specific input rather than carrying stale content into the timer form

### Requirement: Template placeholder resolution
For `type: "template"`, the system SHALL support `{name}`, `{eventTitle}`, and `{roundNumber}` tokens in `content`, and SHALL render a live preview with those tokens resolved against one seeded sample participant registered for the event before the organizer posts.

#### Scenario: Unresolvable token in preview
- **WHEN** the composed text contains a token other than `{name}`, `{eventTitle}`, or `{roundNumber}` (e.g., a typo like `{Name}`)
- **THEN** the preview SHALL render that token literally (unresolved) rather than silently dropping it, so the organizer can see and fix the typo before posting

### Requirement: Timer live preview
For `type: "timer"`, the organizer SHALL set an end time, and the composer SHALL show a live-counting preview identical in appearance to what participants see on the read-side feed.

#### Scenario: End time in the past
- **WHEN** the organizer sets a timer end time earlier than the current time
- **THEN** the system SHALL block posting and show a validation message, since a countdown that's already expired provides no value

### Requirement: Posting appends immediately
Posting any item type SHALL create a new `BroadcastItem` (per `docs/Data Model.md`) with `createdAt` set to the current time and `authorId` set to the organizer, and SHALL make it appear at the top of the feed history immediately without a page reload.

#### Scenario: Post a group item
- **WHEN** a `BroadcastItem` of `type: "group"` is posted with a `teamId`
- **THEN** it SHALL appear in the feed with that `teamId` attached, so the participant read-side capability can detect "is this my group" per its own spec

### Requirement: True-to-life preview and reach
The composer SHALL preview the update exactly as a registrant will see it, including the live timer. It SHALL show how many registrants it will reach, warn about unknown tokens, fill `{eventTitle}` and `{roundNumber}` when posting (leaving `{name}` per reader), and notify every registrant on posting.

#### Scenario: Unknown token
- **WHEN** a template message contains `{teamName}`
- **THEN** posting is blocked and the unknown token is named
