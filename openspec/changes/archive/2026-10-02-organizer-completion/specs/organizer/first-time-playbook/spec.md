# Spec Delta

## ADDED Requirements

### Requirement: Per-event, self-completing progress
Playbook progress SHALL be tracked per event. Steps Hyfe can detect SHALL complete themselves: registration opened, teams auto-grouped, an update posted, prizes set, two or more packages, sponsor interest received. Other steps SHALL be ticked manually. Items SHALL keep their order, and finishing every step SHALL show a completion message.

#### Scenario: Briefing posted
- **WHEN** the organizer posts the first update for the event
- **THEN** "Send one consolidated briefing" shows as done in Hyfe
