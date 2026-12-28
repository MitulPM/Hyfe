<p align="center">
  <img src="docs/assets/hyfe-banner.svg" alt="Hyfe: the hackathon operating platform, from registration to judging" width="100%" />
</p>

<p align="center">
  <a href="#how-hyfe-works">How it works</a> ·
  <a href="#capabilities">Capabilities</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#project-status">Project status</a>
</p>

# Hyfe

**A hackathon is more than a registration form.**

Organizing a hackathon often means stitching together forms, spreadsheets, chat groups, project submission portals and judging sheets. Participants lose track of what comes next; organizers maintain duplicate records; judges need dependable criteria; sponsors and recruiters need clear consent boundaries.

Hyfe 2.0 is a full-stack hackathon operations project designed around these interconnected workflows. It connects discovery, enrollment, event-scoped teams, project submissions, optional judging and post-event reporting in one continuous event record.

The project also explores how opportunities can extend beyond the event through recruiter and sponsor workflows, without treating participant data as a freely available lead list.

> **Project status:** development-stage beta candidate. The repository contains the application, migrations and test suites; a real-event pilot and production deployment are not yet established.

## How Hyfe works

```mermaid
flowchart LR
    A["Discover event"] --> B["Register"]
    B --> C["Join or form team"]
    C --> D["Build and submit"]
    D --> E["Optional judging"]
    E --> F["Event report"]
    D --> F
```

| Role | What they need | Hyfe's approach |
| --- | --- | --- |
| **Participants** | Find relevant events, join teams and submit work on time | Event discovery, registration, invitations, tasks and submissions |
| **Organizers** | Run events without juggling disconnected tools | Event publishing, enrollment, team coordination and event reports |
| **Judges** | Evaluate submissions using consistent criteria | Rubrics, judge invitations, scoring and review workflows |
| **Recruiters** | Discover opportunities with appropriate permission | Recruiter profiles, jobs, interview scheduling and candidate pipeline modules |
| **Sponsors** | Coordinate event participation and assess engagement | Sponsorship tiers, booths, leads and ROI records |

## Capabilities

The following modules are represented in the current source tree. Their presence does not establish that every workflow is production-qualified.

| Domain | Key scope |
| --- | --- |
| **Identity & privacy** | Google OAuth integration, participant profiles, role grants, privacy settings, consent history |
| **Event operations** | Draft, publish and cancel events; discover published events; register and cancel enrollment |
| **Teams** | Event-scoped memberships, invitations and acceptance/decline flows, team tasks |
| **Submissions & communication** | Project details, repository/demo links, submission status, notifications and conversations |
| **Judging & reporting** | Rubric criteria, judge invitations, score records and event results |
| **Recruiting** | Recruiter profiles, job postings, interview proposals and candidate pipeline |
| **Sponsorship** | Sponsor profiles, tier management, booth coordination, lead capture and ROI records |

### Design decisions

- **One continuous event record.** Tie enrollment, teams, submissions and judging to the relevant event.
- **Event-scoped participation.** A participant's membership and submission belong to a specific event; capacity, deadlines and state changes should be enforced at the database boundary.
- **Consent is explicit.** Privileged roles require approval; talent visibility and recruiter contact should depend on participant consent.
- **Reports must reflect evidence.** A registration does not establish attendance, a score does not establish a verified credential, and a sponsor lead does not establish a hire.
- **Operations before expansion.** Qualify the organizer-to-participant workflow at a real event before treating the recruiter and sponsor modules as production capabilities.

## Architecture

```mermaid
flowchart TB
    U["Browser · React 19 · TypeScript"] --> R["React Router 7 · loaders and actions"]
    R --> W["Cloudflare Workers"]
    W --> S["Supabase Auth · Google OAuth"]
    W --> Q["Server queries and commands"]
    Q --> P["PostgreSQL"]
    P --> X["RLS policies · constraints · transactional RPCs"]
```

| Layer | Technologies |
| --- | --- |
| Application | React 19, React Router 7, TypeScript, Vite |
| UI | Tailwind CSS 4, Radix UI primitives, React Hook Form, Lucide |
| Validation | Zod |
| Server | Cloudflare Workers, Wrangler |
| Data & identity | Supabase, PostgreSQL, row-level security, Google OAuth |
| Testing | Vitest, Playwright, axe-core |
| Tooling | pnpm, GitHub Actions |

The schema and row-level security policies are maintained as [SQL migrations](supabase/migrations/). Server-side query and command modules separate reads from mutations, with database constraints and RPCs supporting cross-record operations.

## Getting started

### Prerequisites

- Node.js and pnpm (the existing CI configuration specifies Node.js 26 and pnpm 12).
- A disposable local or development Supabase project with the repository's migrations applied.
- Google OAuth configured in Supabase for authentication testing.
- Docker and the Supabase CLI if using a local Supabase instance.

### Install and run

```bash
git clone https://github.com/MitulPM/Hyfe.git
cd Hyfe
pnpm install --frozen-lockfile
cp .env.example .env
pnpm run dev
```

Populate the local environment before exercising database-backed routes. The development server is configured for `http://localhost:5173`.

### Configuration

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase API URL |
| `VITE_SUPABASE_ANON_KEY` | Public anon key |
| `PUBLIC_SITE_URL` | Application origin for local configuration |
| `GOOGLE_OAUTH_CLIENT_ID` / `GOOGLE_OAUTH_CLIENT_SECRET` | OAuth configuration placeholders; configure the provider in Supabase and keep secrets server-side |

See [`.env.example`](.env.example) for the available placeholders. Never commit real credentials or expose a service-role key in the browser. Full local onboarding and OAuth/session persistence require further qualification.

### Verification commands

```bash
pnpm run typecheck
pnpm run lint
pnpm run test
pnpm run build
pnpm run test:e2e
```

Playwright requires installed browser binaries and a working development environment. The repository also defines `pnpm run check` for TypeScript, build and Wrangler deployment dry-run validation.

## Project structure

```text
app/
  components/         Shared UI and interaction primitives
  routes/             Public and role-specific application routes
  domain/             Domain types and validation
  server/             Authentication, data access, queries and commands
supabase/
  migrations/         Database schema, access policies and RPCs
workers/              Cloudflare Worker entry point
tests/
  unit/                Schema and role tests
  e2e/                 Browser and accessibility tests
docs/                  Architecture decisions and verification history
.github/workflows/     CI definition
```

## Project status

Hyfe's implementation record describes P0–P9 development slices, from foundation and identity through beta hardening. The December 23, 2026 development log reports 93 passing unit tests, a passing TypeScript/build check, and 14 passing accessibility checks with one skipped. These are historical reported local checks, **not an independent production qualification**.

The [recorded hosted CI run](https://github.com/MitulPM/Hyfe/actions/runs/51325453594) failed during toolchain setup before executing the test steps. Integration checks requiring a local Supabase database, reliable authenticated sessions, cross-role authorization and a real-event pilot remain necessary before public beta.

| Milestone | Current position |
| --- | --- |
| Core event lifecycle | Source implementation present; integrated pilot pending |
| Recruiter and sponsor workflows | Source modules present; real-world and consent qualification pending |
| Database security | Migration policies present; live integration tests pending |
| Deployment | Cloudflare Worker configuration present; production setup and release approval pending |

For the detailed development record, see:

- [Master implementation plan](MASTER_IMPLEMENTATION_PLAN.md)
- [Progress and test evidence](PROGRESS.md)
- [Architecture decision log](docs/DECISION_LOG.md)
- [Known blockers](BLOCKERS.md)
- [Requirements traceability matrix](REQUIREMENTS_TRACEABILITY_MATRIX.md)

---

**Hyfe** is a project by [Mitul Kumar](https://github.com/MitulPM), exploring how a coherent, multi-role event lifecycle can reduce coordination overhead while preserving participant agency and evidence integrity.
