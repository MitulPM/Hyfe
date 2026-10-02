# ux/content-width

## Purpose

Desktop pages leave a dead right column. This capability records the UI/UX upgrade rule that fixes it (see docs/UI-UX Audit.md).

## Requirements

### Requirement: Balanced desktop layout
At widths of 1280px and above, dashboards SHALL use the full content width, and detail pages SHALL place secondary information in a side rail.

#### Scenario: Balanced desktop layout
- **WHEN** the participant dashboard is opened at 1440px
- **THEN** content spans the main column without a large empty right area
