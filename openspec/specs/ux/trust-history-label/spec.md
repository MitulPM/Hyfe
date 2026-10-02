# ux/trust-history-label

## Purpose

Trust history counts exceed the visible on-platform list without explanation. This capability records the UI/UX upgrade rule that fixes it (see docs/UI-UX Audit.md).

## Requirements

### Requirement: Explained history counts
Wherever hackathon totals appear next to the on-Hyfe list, the UI SHALL state how many are on Hyfe and that the total includes events elsewhere.

#### Scenario: Explained history counts
- **WHEN** a profile lists 2 Hyfe hackathons and a total of 6
- **THEN** the summary reads '6 entered (2 on Hyfe)'
