# Spec Delta

## Purpose

Lets an organizer create and edit the `Event` that every other organizer capability (broadcast, auto-grouping, sponsor matching, judging) operates against.

## ADDED Requirements

### Requirement: Required fields block publishing
The system SHALL require `title`, `theme`, `mode`, `city`, `capacity`, and `dates.regDeadline` before an event can be published; an event missing any of these SHALL remain in `draft` and SHALL NOT appear on `/participant/feed`, `/investor/discover`, or `/search`.

#### Scenario: Publish blocked on missing required field
- **WHEN** the organizer submits the form with `capacity` empty
- **THEN** the system SHALL show an inline validation error on that field and SHALL NOT transition the event out of draft

#### Scenario: All required fields present
- **WHEN** the organizer submits the form with every required field filled
- **THEN** the system SHALL allow publishing, setting the event visible to the other capabilities listed above

### Requirement: Sponsorship tiers are a repeatable sub-form
The system SHALL let the organizer add, edit, and remove `sponsorshipTiers` entries (`name`, `price`, `perks: string[]`), matching the shape in `docs/Data Model.md`, with at least one tier required before publishing since `organizer/sponsor-investor-matching` and `investor/sponsorship-tier-detail` both depend on at least one tier existing.

#### Scenario: Publishing with zero sponsorship tiers
- **WHEN** the organizer attempts to publish an event with an empty `sponsorshipTiers` array
- **THEN** the system SHALL block publishing and prompt for at least one tier

### Requirement: Edit form pre-fills from the existing event
The edit route (`/organizer/events/:id/edit`) SHALL load and pre-fill every field from the existing `Event` record, and SHALL only allow editing by the event's own `organizerId`.

#### Scenario: Non-owner visits the edit route
- **WHEN** the current viewer's user id does not match the event's `organizerId`
- **THEN** the system SHALL NOT render the edit form (redirect to the read-only Event Detail page instead)
