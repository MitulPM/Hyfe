# ux/scrollable-tabs-affordance

## Purpose

Mobile event tabs hide Sponsors/Report off-screen. This capability records the UI/UX upgrade rule that fixes it (see docs/UI-UX Audit.md).

## Requirements

### Requirement: Discoverable overflowing tabs
When a tab row overflows, it SHALL show an edge fade and SHALL scroll the active tab into view.

#### Scenario: Discoverable overflowing tabs
- **WHEN** the organizer opens Sponsors on a phone
- **THEN** the Sponsors tab is visible and the row shows that more tabs exist
