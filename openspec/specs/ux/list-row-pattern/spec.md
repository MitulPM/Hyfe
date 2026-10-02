# ux/list-row-pattern

## Purpose

List rows differ in hover, padding and affordance. This capability records the UI/UX upgrade rule that fixes it (see docs/UI-UX Audit.md).

## Requirements

### Requirement: Consistent list rows
Navigable list rows SHALL share one component with the same padding, hover state and trailing affordance.

#### Scenario: Consistent list rows
- **WHEN** any navigable list is hovered
- **THEN** the row highlights and shows the same trailing chevron
