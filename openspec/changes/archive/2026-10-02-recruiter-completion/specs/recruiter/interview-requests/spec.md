# Spec Delta

## ADDED Requirements

### Requirement: Candidate picks the time
A request SHALL carry up to three proposed times. The candidate SHALL pick one (it becomes Scheduled at that time) or decline. The recruiter SHALL be able to withdraw a request until it's scheduled. Each change SHALL notify the other side. The page SHALL group requests into waiting, scheduled, and declined or withdrawn.

#### Scenario: Withdrawing
- **WHEN** the recruiter withdraws a request that's still waiting
- **THEN** it moves to "Declined or withdrawn" and the candidate is notified
