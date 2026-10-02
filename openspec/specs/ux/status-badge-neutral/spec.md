# ux/status-badge-neutral

## Purpose

Lime fills on every status badge dilute the accent. This capability records the UI/UX upgrade rule that fixes it (see docs/UI-UX Audit.md).

## Requirements

### Requirement: Neutral status badges
Status badges SHALL render as neutral outlined labels with a status dot. A lime fill SHALL be reserved for states that require the viewer's action.

#### Scenario: Neutral status badges
- **WHEN** a list shows several open events
- **THEN** their status badges are neutral with a dot, not lime-filled
