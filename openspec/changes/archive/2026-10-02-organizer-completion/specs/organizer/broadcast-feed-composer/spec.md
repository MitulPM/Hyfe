# Spec Delta

## ADDED Requirements

### Requirement: True-to-life preview and reach
The composer SHALL preview the update exactly as a registrant will see it, including the live timer. It SHALL show how many registrants it will reach, warn about unknown tokens, fill `{eventTitle}` and `{roundNumber}` when posting (leaving `{name}` per reader), and notify every registrant on posting.

#### Scenario: Unknown token
- **WHEN** a template message contains `{teamName}`
- **THEN** posting is blocked and the unknown token is named
