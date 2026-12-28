<p align="center">
  <img src="docs/assets/hyfe-banner.svg" alt="Hyfe. Hackathons, connected." width="100%" />
</p>

<p align="center">
  <a href="#the-project">The project</a> &nbsp;·&nbsp;
  <a href="#the-event-lifecycle">Lifecycle</a> &nbsp;·&nbsp;
  <a href="#architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#getting-started">Get started</a> &nbsp;·&nbsp;
  <a href="#project-status">Status</a>
</p>

# Hyfe

**Hackathons bring people together to build something. Running one shouldn't mean bringing a collection of disconnected tools together, too.**

A participant might discover an event on one website, register through a form, find teammates in a chat, submit a project through another portal, and wait for results in a spreadsheet. The organizer has to reconcile all of those transitions.

Hyfe is a full-stack project exploring a more coherent model: a hackathon as a continuous event record, from discovering an opportunity to documenting what was built.

## The project

Hyfe brings event operations, team collaboration, project submissions, judging and reporting into a shared workspace. The core design is centered on the relationship between a specific **event, its participants, their teams and their work**.

The initial focus is independent hackathon organizers and participants. Recruiter and sponsor modules explore what can happen after and around the event, with participant consent and role boundaries as explicit design constraints.

## The event lifecycle

### Five roles, five journeys

Each role has a different objective, handoff, and permission boundary within the same event.

![Participant journey: Discover, Register, Form a team, Collaborate, Submit work, View outcome](docs/assets/journey-participant.svg)

![Organizer journey: Create event, Publish, Manage roster, Coordinate, Run judging, Publish report](docs/assets/journey-organizer.svg)

![Judge journey: Get invited, Accept invite, Review rubric, Review submissions, Record scores, Hand off results](docs/assets/journey-judge.svg)

![Recruiter journey: Set up profile, Define opportunity, Publish job, Review candidates, Schedule interview, Track pipeline](docs/assets/journey-recruiter.svg)

![Sponsor journey: Set up profile, Explore tiers, Register, Confirm booth, Record leads, Review ROI](docs/assets/journey-sponsor.svg)

These workflows are represented in the repository's application routes, command/query modules and migrations. Source implementation is not the same as live operational acceptance.

### What makes the event record meaningful?

- **Context stays with the event.** Registrations, teams, submissions and judging records are tied to the relevant event rather than reconciled across unrelated systems.
- **Participation is a state, not a label.** Capacity, team membership, invitation transitions and submission deadlines belong in the application and database rules.
- **Permissions matter.** Identity, role grants, privacy settings and consent history are part of the design, not an afterthought.
- **Evidence is not inflated.** Registering is not attending. A score is not a verified credential. A lead is not a hire.

## Architecture

Hyfe uses React Router on Cloudflare Workers with Supabase for authentication and relational data.

```mermaid
flowchart TB
    A["Browser · React · TypeScript"] --> B["Cloudflare Workers · React Router"]
    B --> C["Loaders / actions"]
    C --> D["Server commands / queries"]
    D --> E["Supabase · PostgreSQL"]
    B --> F["Supabase Auth · Google OAuth"]
    E --> G["RLS policies · constraints · RPCs"]
```

| Layer | Implementation |
| :--- | :--- |
| **Frontend** | React 19, React Router 7, TypeScript, Tailwind CSS 4, Radix UI |
| **Server & runtime** | Cloudflare Workers, Vite, Wrangler |
| **Data & identity** | Supabase, PostgreSQL, Google OAuth, row-level security |
| **Validation & forms** | Zod, React Hook Form |
| **Verification** | Vitest, Playwright, axe-core, GitHub Actions |

The [SQL migrations](supabase/migrations/) define the data model and access policies. Server queries and commands separate reads from mutations; database constraints and transactional RPCs support operations that span multiple records.

## Getting started

### Requirements

Use Node.js 24 and pnpm 11.25.0, plus a disposable Supabase development project. To run the database locally, use the Supabase CLI with Docker.

```bash
git clone https://github.com/MitulPM/Hyfe.git
cd Hyfe
pnpm install --frozen-lockfile
cp .env.example .env
pnpm run dev
```

Populate the Supabase URL and public anon key in `.env`, apply the [database migrations](supabase/migrations/) to your development database, and configure Google OAuth with the appropriate callback. Open `http://localhost:5173`.

See [`.env.example`](.env.example) for placeholders. Keep OAuth secrets server-side; never commit credentials or expose the Supabase service-role key in client code. Complete OAuth/session and database-backed onboarding still need integrated verification.

### Development commands

| Command | Purpose |
| :--- | :--- |
| `pnpm run dev` | Development server |
| `pnpm run typecheck` | Generate types and check TypeScript |
| `pnpm run lint` | TypeScript lint check |
| `pnpm run test` | Unit tests |
| `pnpm run test:e2e` | Playwright browser tests (browsers and environment required) |
| `pnpm run build` | Application build |
| `pnpm run check` | TypeScript, build and Wrangler dry-run checks |

The Cloudflare deployment configuration exists in [`wrangler.json`](wrangler.json). Do not treat the local starter configuration as an approved production deployment.

## Repository map

```text
app/
  components/      Reusable interface primitives
  routes/          Public and role-specific workflows
  domain/          Domain types and validation
  server/          Auth, data access, queries and commands
supabase/
  migrations/      Schema, RLS policies and transactional RPCs
workers/           Cloudflare Worker entry point
tests/             Unit, browser and accessibility tests
docs/              Decision history and project visuals
```

## Project status

> **Development-stage beta candidate.** Hyfe is deployed at [hyfe.mitul-kumar.workers.dev](https://hyfe.mitul-kumar.workers.dev). Google sign-in and first-time profiles have been exercised by the owner; the cross-role event journeys require further integrated qualification.

The development log for December 23, 2026 reports **93 passing unit tests** and **14 passing accessibility checks, with one skipped**, plus successful local typecheck and build. The [hosted CI run](https://github.com/MitulPM/Hyfe/actions/runs/52292935483) failed during Node setup before executing the tests.

The next meaningful milestone is an authorized real-event pilot after qualifying authentication/session persistence, database-level role isolation and the end-to-end organizer/participant workflow. Recruiter and sponsor workflows require their own consent and live integration checks before broader release.

| Project documents | Purpose |
| :--- | :--- |
| [Implementation plan](docs/development/MASTER_IMPLEMENTATION_PLAN.md) | Scope, delivery phases and acceptance gates |
| [Progress](docs/development/PROGRESS.md) | Development record and reported verification |
| [Decision log](docs/DECISION_LOG.md) | Engineering and product decisions |
| [Blockers](docs/development/BLOCKERS.md) | Unresolved dependencies |
| [Traceability matrix](docs/development/REQUIREMENTS_TRACEABILITY_MATRIX.md) | Requirement-to-evidence structure |

---

<p align="center">
  <strong>Hyfe</strong> · A project by <a href="https://github.com/MitulPM">Mitul Kumar</a><br/>
  Exploring a connected, evidence-aware operating model for hackathons.
</p>
