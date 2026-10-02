# organizer/message-template-library

## Purpose

Lets an organizer save and reuse `{placeholder}` message templates instead of retyping the same round-reminder or welcome text for every event.

## Requirements

### Requirement: List, create, edit, delete
The page SHALL list all `MessageTemplate` records where `organizerId` matches the current organizer, and SHALL let the organizer create a new one, edit an existing one's `label`/`body`, or delete one.

#### Scenario: Deleting a template in use
- **WHEN** the organizer deletes a template that was previously used to post a `BroadcastItem`
- **THEN** deletion SHALL only remove the `MessageTemplate` record; already-posted `BroadcastItem`s (which store resolved `content`, not a reference to the template) SHALL be unaffected

### Requirement: Placeholder token consistency
Templates SHALL support exactly the same tokens the broadcast composer resolves (`{name}`, `{eventTitle}`, `{roundNumber}`), so a template written here behaves identically when used from `organizer/broadcast-feed-composer`'s template picker.

#### Scenario: New organizer has no templates yet
- **WHEN** an organizer with zero `MessageTemplate` records visits this page
- **THEN** the system SHALL show the seeded starter templates (per `docs/Data Model.md`'s seed data) rather than a bare empty state, since `docs/Page Specs - Organizer.md` specifies starter templates by default

### Requirement: Starter templates and safe deletion
With no templates, the library SHALL offer starter templates (briefing, round reminder, find your team, results). Editing SHALL offer token chips, warn about unknown tokens and preview the result. Deleting SHALL require confirmation. Each template SHALL open the composer prefilled.

#### Scenario: First visit
- **WHEN** an organizer with no templates opens the library
- **THEN** they can add the four starter templates in one action
