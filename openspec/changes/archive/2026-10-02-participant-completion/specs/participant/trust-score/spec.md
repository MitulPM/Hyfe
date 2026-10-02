# Spec Delta

## ADDED Requirements

### Requirement: Explained, recomputed score
The page SHALL show each source's points out of its weight (GitHub 45, LinkedIn 25, history 30). Connecting or disconnecting a source SHALL reveal or hide its seeded values and recompute the score everywhere it appears. The page SHALL list concrete ways to raise the score.

#### Scenario: Connecting LinkedIn
- **WHEN** a participant connects LinkedIn
- **THEN** its endorsements and connections appear with their points, and the overall score rises
