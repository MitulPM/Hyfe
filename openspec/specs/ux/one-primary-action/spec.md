# ux/one-primary-action

## Purpose

Several equal lime buttons compete on one screen. This capability records the UI/UX upgrade rule that fixes it (see docs/UI-UX Audit.md).

## Requirements

### Requirement: One primary action per view
Each view SHALL show at most one primary-styled action, the most likely next step. Investor packages SHALL mark one recommended package as primary; event headers SHALL use outline for Edit.

#### Scenario: One primary action per view
- **WHEN** an investor opens an event's packages
- **THEN** only the recommended package's button is lime; the others are outline
