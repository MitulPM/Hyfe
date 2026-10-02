# conversations/team-invite-card

## Purpose

Team invites are requests. This capability records the requirement that resolves it.

## Requirements

### Requirement: Team invite card
A team invite SHALL render as a card the invitee can accept or decline; it SHALL show Expired when the team is full or teams have locked.

#### Scenario: Team invite card
- **WHEN** the team fills before the invitee responds
- **THEN** the card shows Expired and cannot be accepted
