# Spec Delta

## ADDED Requirements

### Requirement: Eligibility and per-event scope
Team matching SHALL require an event. Without one, it SHALL list the viewer's registered events that are still forming teams. Only registrants SHALL see candidates, and only while the event is registration-open or registration-closed. The skill gap SHALL use the viewer's team at that event. Sending an invite SHALL be unavailable when the viewer's team has reached the event's maximum size.

#### Scenario: Not registered
- **WHEN** a participant opens matching for an event they aren't registered for
- **THEN** they are asked to register first, and no candidates are shown
