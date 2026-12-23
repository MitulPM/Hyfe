# Decision and evidence log — HYFE 2.0

## Planning baseline — 2026-12-23

- Decision: New React Router v8 full-stack TypeScript application on Cloudflare Workers; Supabase PostgreSQL/Auth with RLS; free-tier beta with documented risk.
- Reason: Official Cloudflare starter minimizes deployment layers; relational database transactions suit cross-role workflows.
- Decision: Organizer-participant operations first; recruiter/sponsor modules after proven pilot.
- Decision: No payments, fake verification, or inferred attendance. Google OAuth for initial beta; manual privilege approval.
- Evidence: external reference links in docs/11_RESEARCH.md; no implementation, test, user research or deployment evidence yet.

## Agent log template (append per milestone)

- Date / milestone / commit:
- Changed files:
- Decisions and alternatives:
- Test commands + literal observed results:
- Migrations and RLS checks:
- Accessibility/mobile evidence:
- Risk, known issue, next human decision:

## P0 — Foundation — 2026-12-23

- Date / milestone / commit: 2026-12-23 / P0 scaffold / pending
- Changed files:
  - package.json (pnpm scripts, deps: @supabase/ssr, @supabase/supabase-js, zod, react-hook-form, @hookform/resolvers, class-variance-authority, clsx, tailwind-merge, lucide-react, @radix-ui/*, vitest, playwright, tsconfig path aliases)
  - package-lock.json → pnpm-lock.yaml (converted to pnpm)
  - .env.example (env var names only, no values)
  - app/app.css (Hyfe design tokens from docs/06_DESIGN.md)
  - app/lib/utils.ts (cn utility with clsx + twMerge)
  - app/components/ui/button.tsx, card.tsx, input.tsx, toast.tsx (shadcn primitives)
  - app/components/shared/index.tsx (EmptyState, ErrorState, Loading, StatusBadge)
  - app/routes.ts (public routes: index, login, events, privacy, terms, support)
  - app/routes/index.tsx (landing page), login.tsx, events.tsx, privacy.tsx, terms.tsx, support.tsx
  - app/server/db/supabase/server.ts, browser.ts (Supabase client factory)
  - app/domain/types/index.ts (domain type placeholders)
  - server/db/index.ts (db exports)
  - tsconfig.json (path aliases, node types)
  - .github/workflows/ci.yml (CI pipeline)
  - UNIFIED_MCP_SKILL_REGISTRY.md (complete skill inventory)
  - MASTER_IMPLEMENTATION_PLAN.md (P0-P9 plan, acceptance criteria, golden journeys, release gates)
  - PROGRESS.md, BLOCKERS.md, BUG_REGISTRY.md, TECHNICAL_DEBT.md, REVIEW_HISTORY.md, REQUIREMENTS_TRACEABILITY_MATRIX.md
- Decisions and alternatives:
  - create-cloudflare CLI is retired; used create-react-router@8.5.5 with cloudflare/templates/react-router-starter-template instead
  - pnpm instead of npm (per PLANS.md)
  - Relative imports instead of @/ path aliases (project references don't resolve path aliases reliably)
  - Playwright browsers cannot install locally (no sudo); E2E tests deferred to CI
- Test commands + literal observed results:
  - `pnpm run typecheck` — PASS (no errors)
  - `pnpm run build` — PASS (client + SSR build, 2.17s + 1.25s)
  - `pnpm run test` — not yet run (no test files yet)
- Migrations and RLS checks: not yet (P1)
- Accessibility/mobile evidence: not yet (P6)
- Risk: Playwright E2E cannot run locally without browser dependencies; CI will handle
- Next human decision: None required for P0 scaffold
