# ux/aria-fixes

## Purpose

axe flags prohibited aria-label, unnamed progress bars, an invalid aria value and an unnamed QR svg. This capability records the UI/UX upgrade rule that fixes it (see docs/UI-UX Audit.md).

## Requirements

### Requirement: No serious ARIA violations
Icons conveying state SHALL use role=img with a label; progress bars SHALL have accessible names; tab triggers SHALL have valid ids; the QR code SHALL have a text alternative.

#### Scenario: No serious ARIA violations
- **WHEN** axe runs on the playbook, tracking, composer and sponsors pages
- **THEN** no aria-prohibited-attr, aria-progressbar-name, aria-valid-attr-value or svg-img-alt violations remain
