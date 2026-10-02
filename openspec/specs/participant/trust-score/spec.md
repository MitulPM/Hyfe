# participant/trust-score

## Purpose

Displays a participant's mocked verified-skill signal — a designed concept, never claimed as a real integration, per `docs/Decision Log.md`.

## Requirements

### Requirement: Score breakdown display
The page SHALL display `TrustScoreBreakdown.overallScore` (0-100) with a color derived from `scoreColor` (red→lime→green), and the `github`, `linkedin`, and `hackathonHistory` sub-breakdowns.

#### Scenario: Not yet connected
- **WHEN** `connected.github` is `false`
- **THEN** the GitHub sub-section SHALL show a "Connect GitHub" call to action instead of the (zeroed) breakdown numbers

### Requirement: Mocked connect action
Clicking "Connect GitHub" or "Connect LinkedIn" SHALL set that source's `connected` flag to `true` and reveal its already-seeded breakdown values. It SHALL NOT navigate away from the page, open a real OAuth popup, or make a network request.

#### Scenario: Connecting GitHub
- **WHEN** the viewer clicks "Connect GitHub" with `connected.github` currently `false`
- **THEN** the page SHALL, without a page navigation or loading spinner longer than a brief deliberate animation, flip to showing the seeded `github` breakdown and recompute `overallScore` if the seed data implies a change

### Requirement: Honest framing copy
The page SHALL include visible copy explaining what the score represents and that it is a demonstrated concept, consistent with `docs/Decision Log.md`'s instruction not to overstate mocked features as real.

#### Scenario: Copy present
- **WHEN** the page renders
- **THEN** explanatory text SHALL be visible without requiring a click/expand action

### Requirement: Explained, recomputed score
The page SHALL show each source's points out of its weight (GitHub 45, LinkedIn 25, history 30). Connecting or disconnecting a source SHALL reveal or hide its seeded values and recompute the score everywhere it appears. The page SHALL list concrete ways to raise the score.

#### Scenario: Connecting LinkedIn
- **WHEN** a participant connects LinkedIn
- **THEN** its endorsements and connections appear with their points, and the overall score rises
