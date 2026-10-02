# recruiter-pipeline/stage-derivation

## Purpose

Recruiter pipeline (Plan v2 P5). This capability records the requirement that resolves it.

## Requirements

### Requirement: Derived pipeline stages
Each candidate in a recruiter's pipeline SHALL have a stage derived from existing data: Shortlisted, Contacted, Interview requested, Scheduled, Closed.

#### Scenario: Derived pipeline stages
- **WHEN** a recruiter messages a shortlisted candidate
- **THEN** the candidate moves to Contacted
