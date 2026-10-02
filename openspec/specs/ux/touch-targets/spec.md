# ux/touch-targets

## Purpose

Many controls are 24–28px tall on touch screens. This capability records the UI/UX upgrade rule that fixes it (see docs/UI-UX Audit.md).

## Requirements

### Requirement: Touch-sized targets
On coarse-pointer devices, interactive controls SHALL be at least 40px in their smaller dimension.

#### Scenario: Touch-sized targets
- **WHEN** the talent page is opened on a phone
- **THEN** skill chips, star buttons and small buttons measure at least 40px
