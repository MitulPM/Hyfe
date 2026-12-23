---
name: hyfe-release-gate
category: project
description: Evidence-based launch/no-go with risks and rollback before staging/production release
---

# hyfe-release-gate

**Purpose:** Gate every release to staging/production with evidence-based criteria.

**When to invoke:** Before any deploy to staging or production environment.

**Pre-release verification checklist:**

### 1. Code Quality
- `pnpm run typecheck` — PASS (zero errors)
- `pnpm run build` — PASS (client + SSR)
- `pnpm run test` — PASS (all unit tests)
- `pnpm run lint` — PASS (zero warnings)
- No `any` types in production code
- No console.log/debugger in production

### 2. Security
- RLS integration tests pass (requires local Supabase)
- Cross-role authorization manually verified
- No secrets in code, env, or build output
- No service-role usage in frontend
- Dependency audit: `pnpm audit` — no critical/high
- CodeQL SAST scan — no new findings

### 3. Functionality
- Golden journeys work end-to-end (E2E tests pass)
- Both roles in each interaction verified
- Loading/empty/error states render
- Notifications fire correctly
- Edge cases handled (capacity, deadline, revocation)

### 4. Accessibility & UX
- WCAG 2.2 AA automated scan — no violations
- Keyboard-only navigation complete
- Mobile + desktop layouts verified
- Reduced motion respected
- Copy reviewed for AI slop / honest communication

### 5. Performance
- LCP < 2.5s (dev estimate)
- CLS < 0.1
- Bundle size within budget
- No layout shifts on load

### 6. Operations
- Migration applies cleanly to staging DB
- Rollback plan documented (migration down)
- Feature flags for risky changes
- Monitoring/alerting configured
- Decision log updated with evidence

**Gate decision:**
- **Launch** — All criteria met, evidence documented
- **Conditional** — Minor issues with documented mitigations
- **No-go** — Critical failures, blockers unresolved

**Rollback criteria:**
- Critical bug affecting >5% users
- Security regression
- Data integrity issue
- Performance regression >50%

**Post-release:**
- 24h monitoring for errors
- User feedback collection
- Decision log updated with outcomes
