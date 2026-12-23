---
name: hyfe-db-security
category: project
description: Schema, RLS, and RPC transaction audit before merging schema/auth/access changes
---

# hyfe-db-security

**Purpose:** Ensure database security for every schema, RLS, and RPC change in HYFE 2.0.

**When to invoke:** For every migration, RLS policy change, or SQL RPC function modification.

**Audit checklist:**
1. **Default-deny RLS** — Every table has `ENABLE ROW LEVEL SECURITY` with explicit policies
2. **Actor matrix** — Policies cover: anon, authenticated self, other participant, organizer-owner, other organizer, recruiter, sponsor, operator
3. **No service-role bypass** — Never use service-role to demonstrate user permissions work
4. **Atomic multi-row operations** — Use SQL RPC functions (not direct INSERT/UPDATE) for transactions spanning multiple tables
5. **RLS as final backstop** — Server validation + RLS; RLS is authoritative
6. **Cross-role testing** — Verify authorization from two authenticated users (different roles)
7. **No SECURITY DEFINER without** — Explicit actor checks, restricted execution rights, safe `search_path`
8. **Unique constraints** — Partial unique indexes for business invariants (e.g., one active team per event)
9. **Check constraints** — Domain integrity at database level
10. **FK cascades** — Appropriate ON DELETE behavior (CASCADE, SET NULL, RESTRICT)
11. **Indexes** — Query performance + FK index coverage
12. **Triggers** — updated_at, capacity guards, deadline enforcement

**For SQL RPC functions:**
- Use `FOR UPDATE` row locking for concurrent safety
- Validate all preconditions inside the transaction
- Return structured result (success, error, data)
- Handle exceptions with `WHEN OTHERS`
- Use `LANGUAGE plpgsql` with `RETURNS TABLE`

**Prohibited patterns:**
- Direct INSERT/UPDATE across multiple tables without RPC
- RLS policies that allow unauthorized reads/writes
- Missing default-deny (FOR ALL without USING/WITH CHECK)
- Service-role key in frontend or CI
- Unvalidated user input reaching database
- Invented cross-role authorization success

**Verification:**
- `pnpm run typecheck` — PASS
- Migration applies cleanly to clean DB
- RLS integration tests pass (requires local Supabase)
- Cross-role authorization manually verified
- Decision log entry with observed outcomes
