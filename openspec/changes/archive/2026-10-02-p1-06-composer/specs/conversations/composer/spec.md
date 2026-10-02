# Spec Delta

## ADDED Requirements

### Requirement: Message composer
The composer SHALL send on Enter, insert a newline on Shift+Enter, and be disabled while empty.

#### Scenario: Message composer
- **WHEN** the user types and presses Enter
- **THEN** the message is sent and the composer clears
