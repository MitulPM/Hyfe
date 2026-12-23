---
name: hyfe-vertical-slice
category: project
description: End-to-end feature milestone implementing UI, server command, PostgreSQL/RLS, counterpart role, notifications, tests, and verification
---

# hyfe-vertical-slice

**Purpose:** Implement a complete vertical slice for each phase (P0-P9) of the HYFE 2.0 product.

**When to invoke:** For every phase implementation that delivers user-facing functionality.

**Required components for each vertical slice:**
1. **Database schema & migrations** — PostgreSQL tables, FKs, unique constraints, check constraints, indexes
2. **RLS policies** — Default-deny, actor-matrix authorization, row-level security
3. **Server commands** — Zod-validated route actions, atomic operations via SQL RPC where needed
4. **Server queries** — Supabase SSR client reads, RLS-enforced
5. **Frontend routes** — React Router v8 routes with loader/action pattern
6. **UI components** — shadcn/Radix + Tailwind v4, loading/empty/error states
7. **Counterpart role experience** — Both sides of the interaction (e.g., invite + accept)
8. **Notifications** — In-app notifications for relevant events
9. **Unit tests** — Zod schema validation, domain logic
10. **Integration tests** — Cross-role authorization, RLS verification
11. **E2E tests** — Playwright flows for golden journeys
12. **Accessibility** — WCAG 2.2 AA, keyboard, focus, live regions
13. **Responsive design** — Mobile, tablet, desktop breakpoints
14. **Decision log entry** — Observed outcomes, commands, blockers

**Verification checklist before declaring complete:**
- `pnpm run typecheck` — PASS
- `pnpm run build` — PASS (client + SSR)
- `pnpm run test` — PASS (unit tests)
- E2E tests pass (when Playwright available)
- No TypeScript errors, no lint warnings
- All RLS policies enforce correct authorization
- Both roles in interaction work end-to-end
- Loading/empty/error states render correctly
- Mobile + desktop layouts verified

**Anti-patterns to avoid:**
- Superficial UI without functional backend
- Fake success messages or mock data in production code
- Client-side authorization without server/RLS enforcement
- Missing counterpart role experience
- Skipping tests or accessibility
- Inventing test/deploy success
