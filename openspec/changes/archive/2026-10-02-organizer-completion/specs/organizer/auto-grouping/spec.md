# Spec Delta

## ADDED Requirements

### Requirement: Team progress and balanced auto-grouping
The Teams tab SHALL list every team at the event. Opening a team SHALL show its timeline: formation (by invite or auto-grouping), each member joining, the team card, the project, each judge's score, and its placement once published.

Auto-grouping SHALL be available while registration is open or closed. It SHALL never propose a group smaller than the event's minimum when others have room. It SHALL show each proposal's skill coverage, average trust and experience mix, allow moving a member to another or a new team, skip anyone who joined a team in the meantime, and notify members when teams are created.

#### Scenario: Four people
- **WHEN** four people without a team are auto-grouped at an event with teams of 2–5
- **THEN** no proposed team has a single member
