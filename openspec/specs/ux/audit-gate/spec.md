# ux/audit-gate

## Purpose

The upgrade needs proof. This capability records the UI/UX upgrade rule that fixes it (see docs/UI-UX Audit.md).

## Requirements

### Requirement: Audit gate
After the UI/UX upgrade, the audit SHALL report no serious or critical axe violations, no console errors and no mobile overflow.

#### Scenario: Audit gate
- **WHEN** the full audit runs
- **THEN** it reports zero serious/critical violations and zero console errors
