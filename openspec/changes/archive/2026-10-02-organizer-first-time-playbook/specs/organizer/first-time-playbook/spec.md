# Spec Delta

## Purpose

Lowers the expertise barrier for a first-time organizer in a city with no prior hackathon culture — content, not just tooling, per `docs/Product Idea.md`'s underserved-cities mission.

## ADDED Requirements

### Requirement: Checklist content
The playbook SHALL present a checklist covering at minimum: a suggested event timeline template, budget range guidance, and sponsor-outreach tips (drawing on the real-world findings in `docs/Problem Statement.md`, e.g., MLH's email cadence guidance, reframed as actionable tips).

#### Scenario: Checking off an item
- **WHEN** the organizer checks off a checklist item
- **THEN** progress SHALL update immediately (a visible progress indicator, e.g., "3 of 8 complete") with `@formkit/auto-animate` transitions on state change

### Requirement: Visibility gated by first-time status
The system SHALL surface this page prominently (e.g., a dashboard callout) only when `OrganizerProfile.isFirstTimeOrganizer` is `true`; organizers with that flag `false` SHALL still be able to reach it via direct navigation but SHALL NOT see it pushed.

#### Scenario: Experienced organizer's dashboard
- **WHEN** `OrganizerProfile.isFirstTimeOrganizer` is `false`
- **THEN** `organizer/dashboard-widgets`' widget set SHALL NOT include a playbook callout
