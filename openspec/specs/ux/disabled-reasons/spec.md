# ux/disabled-reasons

## Purpose

Disabled buttons give no reason. This capability records the UI/UX upgrade rule that fixes it (see docs/UI-UX Audit.md).

## Requirements

### Requirement: Explained disabled actions
Every disabled action SHALL expose its reason as visible helper text or an accessible tooltip.

#### Scenario: Explained disabled actions
- **WHEN** the organizer views judging with no scores
- **THEN** Publish results is disabled with the reason 'Score at least one team first'
