# Spec Delta

## ADDED Requirements

### Requirement: Optional, averaged judging
Judging SHALL be optional. Each judge (the organizer and any invited recruiter) SHALL score teams independently with an overall 0–100 score, or with the four-part rubric (each 1–10, equal weight) when the organizer enables it. A team's score SHALL be the average across judges. Inputs SHALL validate inline without writing invalid values. Scoring SHALL be open while the event is live or judging and the results aren't published. The organizer SHALL be able to publish (notifying team members and judges), unpublish to correct, and invite recruiters as judges.

#### Scenario: Two judges
- **WHEN** the organizer scores a team 80 and an invited recruiter scores it 90
- **THEN** the team's leaderboard score is 85
