# Spec Delta

## ADDED Requirements

### Requirement: One team per event
My Team SHALL show one event at a time (`?eventId=`), with tabs for every event the participant is registered for or teamed at. It SHALL show:
- pending invites for that event
- the YOUR GROUP card
- members linked to their profiles
- next steps: event updates, finding more teammates while the team has room, and starting or opening the team's project

Accepting an invite that completes a team SHALL celebrate. Accepting SHALL fail with a reason when the team is full or the participant already has a team at that event.

#### Scenario: Teamed at two events
- **WHEN** a participant is on teams at two events
- **THEN** each event's tab shows that event's team
