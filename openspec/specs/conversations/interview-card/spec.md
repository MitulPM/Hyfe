# conversations/interview-card

## Purpose

Vertical slice: interview requests live in the thread. This capability records the requirement that resolves it.

## Requirements

### Requirement: Interview request card
An interview request SHALL render as a card in its thread showing its state; the candidate SHALL pick a slot or decline from the card; the card SHALL update wherever the state changes.

#### Scenario: Interview request card
- **WHEN** the recruiter withdraws from the Interviews page
- **THEN** the card in the thread shows Withdrawn
