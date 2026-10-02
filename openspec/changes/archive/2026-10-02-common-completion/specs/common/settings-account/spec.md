# Spec Delta

## ADDED Requirements

### Requirement: Role fields and preferences persist
Settings SHALL save name, city and the active role's fields (participant skills, interests, experience and links; organizer community name; recruiter company, industries and open roles; investor firm and focus areas) to the account. Notification preferences SHALL persist. Turning off deadline reminders SHALL stop deadline notifications for that participant. Resetting data SHALL require confirmation.

#### Scenario: Turning off deadline reminders
- **WHEN** a participant turns off deadline reminders
- **THEN** no new deadline notification is created for them
