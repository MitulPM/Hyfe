# common/about-how-it-works

## Purpose

The mission/mechanism explainer — why Hyfe exists and how the four roles connect, anchored to the research claims in `docs/Problem Statement.md`.

## Requirements

### Requirement: Mission narrative content
The page SHALL state, in prose: (1) that hackathons are common at well-networked colleges and rare in tier-3/4/5 cities due to lack of local organizing culture and sponsor/recruiter/investor visibility, not lack of talent; and (2) that MLH's Fellowship program already proves a version of the organizer↔sponsor mechanism works commercially but is walled to MLH's own network, and Hyfe opens the same mechanism beyond that wall.

#### Scenario: Page loads
- **WHEN** a visitor loads `/about`
- **THEN** both claims SHALL be present in the rendered text, not only implied

### Requirement: Value-chain diagram
The page SHALL render a diagram with exactly four nodes (Participants, Organizers, Recruiters, Investors/Sponsors) and edges showing Participants → Organizers, Organizers → Recruiters, and Organizers → Investors/Sponsors — matching the "one spine" mechanism in `docs/Product Idea.md`, not a fully-connected graph or a linear chain that omits the organizer-as-hub structure.

#### Scenario: Diagram renders
- **WHEN** the page's diagram section is visible
- **THEN** all four nodes and all three edges SHALL be present and legible in both light and dark color schemes per `docs/Style Guide.md`
