# Hosted schema parity — Stage A
**Read-only comparison, 2026-12-29; baseline 040.** No user records were exported into this document.

Structural comparison found only these material differences after normalizing PostgreSQL-version-specific named NOT NULL entries (column nullability is checked separately), equivalent index names and catalog whitespace:

| Difference | Effect | Corrective rule |
|---|---|---|
| Hosted global unique constraint on registrations(event_id,user_id); active-only index missing | A cancelled participant cannot re-register; local acceptance permitted retained history | Create active-only unique index first, remove exact legacy global constraint without CASCADE |
| Hosted global unique constraint on conversation_participants(conversation_id,user_id) plus existing active-only index | A returning team member cannot acquire a new active conversation membership | Verify active-only unique index exists, remove exact legacy global constraint |
| Two hosted-only sponsor_roi INSERT/UPDATE policies | Stale Stage B policy residue; direct relationship privileges remain retired | Remove exactly those policies; do not re-enable any Stage B route or role |

Local through 040: 187 semantic indexes, 116 policies, 284 non-NOT-NULL constraints. Hosted: 188 semantic indexes, 118 policies, 286 non-NOT-NULL constraints. The remaining shapes matched in the comparison. This is metadata evidence, not an assertion of a live pilot or complete equivalence of external auth configuration, extension functions, backups or execution plans.

041 implements the compatibility correction in a guarded, data-preserving migration. A separate disposable legacy fixture reconstructs precisely the observed historical schema and proves it converges to the clean schema, while maintaining exactly one active registration or participant membership. Guarded promotion now verifies constraints/indexes/policies in addition to existing column/data/Auth identity comparisons.

## Advisor findings
Supabase's [security advisor](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable) reports one anonymously executable SECURITY DEFINER function: `public.rls_auto_enable()`, a provider-configured event trigger that returns `event_trigger`, with `ensure_rls` attached. It is not a user-facing application RPC. Do not remove or weaken that auto-RLS safeguard. 49 application authenticated SECURITY DEFINER routines are deliberate scoped commands/reads; their eligibility/membership/owner/operator restrictions are tested rather than replacing them blindly with invoker functions. The password-leak protection advisory remains an external auth configuration review; no provider setting was changed.

Performance advisor: 87 row-level initplan observations, 34 multiple permissive-policy observations, 38 unindexed foreign-key observations, 85 unused-index observations. The hosted workspace has no events, so unused-index counts are not representative load evidence. Keep evidence integrity and permission predicates intact. 041 rewrites only simple row-independent `auth.uid()` calls on frequently-used self-scoped policies to scalar initplans as recommended in [Supabase RLS guidance](https://supabase.com/docs/guides/database/postgres/row-level-security#call-functions-with-select). Do not consolidate intentional audience-union policies or delete indexes based solely on idle statistics.

Pending: exact CI, guarded hosted snapshot rehearsal and promotion, post-promotion catalog equivalence and normal workflow acceptance. Formal pilot remains owner-gated.
