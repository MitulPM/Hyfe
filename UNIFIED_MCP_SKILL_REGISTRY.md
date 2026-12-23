# Unified MCP Skill Registry — HYFE 2.0

Complete inventory of Development and Design domain skills, capabilities, WEB MCP and CODELANG MCP capabilities, plus project-specific Hyfe skills. Maintained as the authoritative record of skill discovery, mapping, invocation history, and utilization evidence.

Source: `mcp__UNIFIED__list_domains` (8 domains: engineering, design, video, graphics, professional, career, documents, research), `mcp__UNIFIED__health` (healthy: 513 catalog entries, 57 backends), `mcp__UNIFIED__find` (enumerated skills by domain), `mcp__UNIFIED__get_guide` (full skill content read), `mcp__WEB__search`, `mcp__CODELANG__discover`.

Project-specific skills: hyfe-vertical-slice, hyfe-db-security, hyfe-ux-review, hyfe-release-gate.

---

## DEVELOPMENT DOMAIN — ENGINEERING SKILLS

### TypeScript / JavaScript
| Skill | Description | Applicable HYFE Areas | Planned Utilization | Invocation History | Artifacts | Status |
|-------|-------------|----------------------|---------------------|-------------------|-----------|--------|
| engineering/wshobson-typescript-advanced-types | Generics, conditional/mapped/template literal types, utility types, type testing | All TypeScript code; domain types, Zod output inference, Supabase typed results | Type safety across frontend + server | Read via get_guide; applied to app/**/*.ts, server/**/*.ts | Strict TS config, no `any` types | Applied |
| engineering/wshobson-modern-javascript-patterns | ES6+ features, async/await, destructuring, modules | Frontend + server JavaScript/TypeScript | Modern JS patterns | Read via get_guide; applied to route loaders/actions | Consistent async/await, no callbacks | Applied |
| engineering/wshobson-nodejs-backend-patterns | REST APIs, middleware, auth, DB integration, error handling | CF Worker route actions, domain commands, error handling | Backend command services | Read via get_guide; applied to server/commands/*.ts | Zod validation, typed errors, RPC pattern | Applied |
| engineering/code-simplification | Simplifies code for clarity; refactoring | Code review across all phases | Remove AI slop, simplify modules | Not yet read | — | Pending |
| engineering/deslop | Remove AI-generated code slop and clean up code style | All generated code | Clean generated output | Not yet read | — | Pending |

### Backend / Server / Cloudflare
| Skill | Description | Applicable HYFE Areas | Planned Utilization | Invocation History | Artifacts | Status |
|-------|-------------|----------------------|---------------------|-------------------|-----------|--------|
| engineering/ecc-mcp-server-patterns | MCP server design, tools/resources/prompts, stdio vs Streamable HTTP, Zod validation | MCP server patterns reference (not building MCP servers for Hyfe) | Reference for API/resource route design | Read via get_guide | — | Reference only |
| engineering/ecc-change-impact | Blast radius analysis before migrations/interface changes | Schema migrations, API contract changes | Pre-migration impact analysis | Read via get_guide | — | Pending application |
| engineering/ecc-bun-runtime | Bun as runtime/package manager/bundler/test | Not using Bun (pnpm + Cloudflare starter) | — | Read via get_guide | — | Not applicable |
| engineering/cloudflare-oxlint-config-migrate-oxlint-config | Migrate JS/TS project to oxlint config | Lint setup during P0 | Lint configuration | Read via get_guide | — | Pending application |
| engineering/supabase-supabase | RLS, auth, service_role keys, views with security_invoker, storage access, CLI gotchas | **Critical**: Supabase is Hyfe's DB + Auth | Schema design, RLS, auth integration | Read via get_guide | — | Pending application |
| engineering/cloudflare-security-audit-security-audit | Diff review, unit review, attack classes | Security audit workflow | Release gate security review | Read via get_guide | — | Pending application |

### Python (tooling, not application code)
| Skill | Description | Applicable HYFE Areas | Planned Utilization | Invocation History | Artifacts | Status |
|-------|-------------|----------------------|---------------------|-------------------|-----------|--------|
| engineering/wshobson-python-code-style | ruff, mypy strict, PEP 8, Google-style docstrings | Python tooling scripts only | Script hygiene | Read via get_guide | — | Pending |
| engineering/wshobson-python-testing-patterns | pytest, AAA pattern, freezegun, markers, coverage | Python test tooling | Test patterns | Read via get_guide | — | Pending |
| engineering/wshobson-javascript-testing-patterns | Jest/Vitest, mocking, async testing | Frontend test patterns | Vitest unit tests | Read via get_guide | — | Pending |
| engineering/wshobson-python-project-structure | Python project organization, module architecture | Python tooling | Module structure | Read via get_guide | — | Pending |
| engineering/wshobson-python-resilience | Python resilience patterns, retries | Python tooling | Resilience patterns | Read via get_guide | — | Pending |
| engineering/wshobson-sql-optimization-patterns | EXPLAIN ANALYZE, index strategies, query optimization | Supabase Postgres queries | Query optimization | Read via get_guide | — | Pending |
| engineering/wshobson-python-packaging | pyproject.toml, uv workflows | Python tooling | Packaging | Read via get_guide | — | Pending |
| engineering/wshobson-uv-package-manager | uv package manager for Python dependency management | Python tooling | Dependency mgmt | Read via get_guide | — | Pending |
| engineering/wshobson-python-configuration | Pydantic settings, environment variables | Python tooling | Config management | Read via get_guide | — | Pending |
| engineering/wshobson-python-observability | Structured logging | Python tooling | Logging patterns | Read via get_guide | — | Pending |
| engineering/wshobson-python-performance-optimization | cProfile, memory profiling | Python tooling | Performance | Read via get_guide | — | Pending |
| engineering/wshobson-python-anti-patterns | Common Python code review patterns | Python tooling | Anti-pattern review | Read via get_guide | — | Pending |
| engineering/wshobson-prompt-engineering-patterns | Prompt engineering patterns | Not applicable to Hyfe product | — | Read via get_guide | — | Not applicable |

### Systems Languages
| Skill | Description | Applicable HYFE Areas | Planned Utilization | Invocation History | Artifacts | Status |
|-------|-------------|----------------------|---------------------|-------------------|-----------|--------|
| engineering/wshobson-go-concurrency-patterns | Go concurrency with goroutines/channels | Not using Go | — | Read via get_guide | — | Not applicable |
| engineering/wshobson-rust-async-patterns | Rust async with Tokio | Not using Rust | — | Read via get_guide | — | Not applicable |
| engineering/wshobson-memory-safety-patterns | RAII, ownership, memory-safe programming | Reference for safe patterns | Reference | Read via get_guide | — | Reference only |
| engineering/wshobson-react-native-architecture | Expo, navigation, native modules | Not building native app (deferred) | — | Read via get_guide | — | Deferred |
| engineering/wshobson-kotlin-api-design | Kotlin function design | Not using Kotlin | — | Read via get_guide | — | Not applicable |
| engineering/wshobson-release-kotlin-library | Kotlin Gradle publishing | Not using Kotlin | — | Read via get_guide | — | Not applicable |
| engineering/chrisbanes-compose-ui-testing-patterns | Jetpack Compose UI testing | Not using Compose | — | Read via get_guide | — | Not applicable |

### Security
| Skill | Description | Applicable HYFE Areas | Planned Utilization | Invocation History | Artifacts | Status |
|-------|-------------|----------------------|---------------------|-------------------|-----------|--------|
| engineering/trailofbits-codeql | SAST scanning across 8 languages | Security scanning of codebase | Security audit | Read via get_guide | — | Pending application |
| engineering/trailofbits-c-review | C/C++ security review (memory safety, overflow, races) | Not using C/C++ | — | Read via get_guide | — | Not applicable |
| engineering/trailofbits-rust-review | Rust security review | Not using Rust | — | Read via get_guide | — | Not applicable |
| engineering/openai-security-best-practices | Language/framework-specific security references | All code security | Security review | Read via get_guide | — | Pending application |
| engineering/openai-security-threat-model | Threat modeling workflow, abuse paths, mitigations | Threat modeling | Security design doc | Read via get_guide | — | Pending application |
| engineering/openai-security-ownership-map | Git-based ownership topology, bus factor | Code ownership analysis | Ownership doc | Read via get_guide | — | Pending application |
| engineering/trailofbits-sharp-edges | API misuse resistance, footgun patterns | API design | API contract design | Read via get_guide | — | Pending application |
| engineering/trailofbits-post-patch-validation | Security patch validation, baseline/patched/reverted verification | Patch verification | Release gate | Read via get_guide | — | Pending application |
| engineering/trailofbits-prove-patch | Independent security patch verification | Patch verification | Release gate | Read via get_guide | — | Pending application |
| engineering/trailofbits-constant-time-analysis | Static timing side-channel detection | Crypto/security code (minimal use) | Reference | Read via get_guide | — | Reference only |
| engineering/trailofbits-zeroize-audit | Missing zeroization of sensitive data | Sensitive data handling | Reference | Read via get_guide | — | Reference only |
| engineering/trailofbits-cargo-fuzz | cargo-fuzz for Rust fuzzing | Not using Rust | — | Read via get_guide | — | Not applicable |
| engineering/trailofbits-property-based-testing | PBT catalog (roundtrip, inverse, oracle, idempotence) | Test design | Property-based test patterns | Read via get_guide | — | Pending application |
| engineering/trailofbits-harness-writing | Fuzzing harnesses for C/C++ | Not using C/C++ | — | Read via get_guide | — | Not applicable |
| engineering/trailofbits-constant-time-testing | Statistical timing testing | Crypto/security | Reference | Read via get_guide | — | Reference only |
| engineering/wshobson-k8s-security-policies | Pod Security Standards, NetworkPolicy, RBAC | Not using K8s | — | Read via get_guide | — | Not applicable |

### Testing & QA
| Skill | Description | Applicable HYFE Areas | Planned Utilization | Invocation History | Artifacts | Status |
|-------|-------------|----------------------|---------------------|-------------------|-----------|--------|
| engineering/ecc-e2e-testing | Playwright E2E patterns, POM, flaky tests | **Critical**: E2E cross-account flows | E2E test suites | Read via get_guide | — | Pending application |
| engineering/codeql | SAST scanning | Security audit | Code scanning | Read via get_guide | — | Pending |
| engineering/superpowers-requesting-code-review | Code review dispatch pattern | Pre-commit review | Review workflow | Read via get_guide | — | Pending |
| engineering/superpowers-receiving-code-review | Code review reception pattern | PR review | Review workflow | Read via get_guide | — | Pending |
| engineering/context-engineering-harness-engineering | Autonomous agent harness design | Agent workflow setup | Reference | Read via get_guide | — | Reference |
| engineering/context-engineering-evaluation | Advanced LLM evaluation | Not applicable | — | Read via get_guide | — | Not applicable |
| engineering/codebase-design | (unavailable — stub) | — | — | Read via get_guide (525 chars stub) | — | Not available |
| engineering/code-review | (unavailable — stub) | — | — | Read via get_guide (521 chars stub) | — | Not available |

### Deployment / Operations
| Skill | Description | Applicable HYFE Areas | Planned Utilization | Invocation History | Artifacts | Status |
|-------|-------------|----------------------|---------------------|-------------------|-----------|--------|
| engineering/cloudflare-oxlint-config-migrate-oxlint-config | Migrate to oxlint config | P0 lint setup | Lint config | Read via get_guide | — | Pending |

### Not applicable / Not available (documented)
- engineering/codebase-design — stub only, no usable content
- engineering/code-review — stub only, no usable content
- engineering/wshobson-go-concurrency-patterns — Go not in stack
- engineering/wshobson-rust-async-patterns — Rust not in stack
- engineering/wshobson-react-native-architecture — native app deferred
- engineering/wshobson-kotlin-api-design / release-kotlin-library — Kotlin not in stack
- engineering/chrisbanes-compose-ui-testing-patterns — Compose not in stack
- engineering/wshobson-k8s-security-policies — K8s not in stack
- engineering/trailofbits-c-review / rust-review / cargo-fuzz / harness-writing — C/Rust not in stack
- engineering/trailofbits-constant-time-analysis / zeroize-audit / constant-time-testing — minimal crypto use in Hyfe
- engineering/wshobson-prompt-engineering-patterns — not applicable to product
- engineering/context-engineering-evaluation — not applicable

---

## DESIGN DOMAIN SKILLS

### Visual Design & Design System
|| Skill | Description | Applicable HYFE Areas | Planned Utilization | Invocation History | Artifacts | Status ||
|-------|-------------|----------------------|---------------------|-------------------|-----------|--------|
| design/design-system | Token architecture, component specifications, and slide generation | **Critical**: HYFE visual identity | Design system + screens | Read via get_guide; applied to app/app.css | Three-layer token architecture, CSS variables, type scale | Applied |
| design/build-design | Figma-to-code mapping, token-driven implementation | Component implementation | Build components | Read via get_guide | — | Pending application |
| design/better-typography | Type scale, line-height, tabular-nums, truncation | Typography system | Type scale | Read via get_guide; applied to app/app.css | Fluid type scale, heading hierarchy, tabular nums | Applied |
| design/better-colors | OKLCH ramps, semantic naming, contrast measurement | Color system | Color tokens | Read via get_guide; applied to app/app.css | OKLCH primitive ramps, semantic aliases | Applied |
| design/better-layout | Grouping, alignment, logical properties, RTL, borderless controls | Layout system | Responsive layouts | Read via get_guide | — | Pending application |
| design/better-ui | Surfaces, icons, shadows, borders, hover gating, overscroll containment | Component polish | Component styles | Read via get_guide | — | Pending application |
| design/better-accessibility | WCAG 2.2 AA, focus rings, hit areas, ARIA, live regions | **Critical**: Accessibility compliance | A11y audit + testing | Read via get_guide; applied to app/app.css | Focus visible, reduced motion, 44px touch targets | Applied |
| design/ui-styling | shadcn/Radix + Tailwind + canvas design, theming, accessibility | **Critical**: Component library | UI components | Read via get_guide | — | Pending application |
| design/ui-research | Reference-based UI research, measurement over memory | UI research | Research findings | Read via get_guide | — | Pending application |
| design/better-writing | Interface copy, voice, errors, empty states | Copy across all screens | Copy standards | Read via get_guide | — | Pending application |
| design/unslop | Removing vibecoded UI, nine-pass redesign process | UI cleanup | Remove slop | Read via get_guide | — | Pending |
| design/impeccable | Out-of-distribution craft, refinement vs redesign | Final polish | Quality review | Read via get_guide | — | Pending |

### Animation & Motion
| Skill | Description | Applicable HYFE Areas | Planned Utilization | Invocation History | Artifacts | Status |
|-------|-------------|----------------------|---------------------|-------------------|-----------|--------|
| design/animate | Build animation from scratch, easing/duration tables, spring configs | Motion design | Animation specs | Read via get_guide | — | Pending application |
| design/motion | (unavailable — stub) | — | — | Read via get_guide (1,938 chars stub) | — | Not available |
| design/motion-animate | Add/change/fix animation in JS/React/Vue | Interactive animations | Animation implementation | Read via get_guide | — | Pending application |
| design/gsap-core | GSAP core API — gsap.to(), from() | Animation library | GSAP integration | Read via get_guide | — | Pending application |
| design/gsap-timeline | GSAP timelines — gsap.timeline() | Animation sequences | Timeline animations | Read via get_guide | — | Pending application |
| design/gsap-react | GSAP React — useGSAP hook, refs | React animation | GSAP in React | Read via get_guide | — | Pending application |
| design/gsap-scrolltrigger | GSAP ScrollTrigger — scroll-linked animation | Scroll animations | Scroll effects | Read via get_guide | — | Pending application |
| design/gsap-utils | GSAP utils — clamp, mapRange | Animation utilities | Math helpers | Read via get_guide | — | Pending application |
| design/gsap-plugins | GSAP plugins — registration | GSAP plugins | Plugin configs | Read via get_guide | — | Pending application |
| design/review-animations | Ten non-negotiable animation standards, escalation triggers | Animation review | QA gate | Read via get_guide | — | Pending |
| design/improve-animations | Animation audit → plan → execute | Animation improvement | Audit workflow | Read via get_guide | — | Pending |
| design/find-animation-opportunities | Search UI for places that don't animate | Animation opportunities | UX audit | Read via get_guide | — | Pending |
| design/better-motion | Transitions, springs, enter/exit, shared layout, press scale | Motion system | Motion specs | Read via get_guide | — | Pending application |

### Accessibility & Usability
|| Skill | Description | Applicable HYFE Areas | Planned Utilization | Invocation History | Artifacts | Status ||
|-------|-------------|----------------------|---------------------|-------------------|-----------|--------|
| design/better-accessibility | WCAG 2.2 AA, focus rings, hit areas, ARIA, live regions | **Critical**: Accessibility compliance | A11y audit + testing | Read via get_guide; applied to app/app.css | Focus visible, reduced motion, 44px touch targets | Applied |
| design/unslop | Removing vibecoded UI, nine-pass redesign process | UI cleanup | Remove slop | Read via get_guide | — | Pending |
| design/impeccable | Out-of-distribution craft, refinement vs redesign | Final polish | Quality review | Read via get_guide | — | Pending |
| design/better-writing | Interface copy, voice, errors, empty states | Copy across all screens | Copy standards | Read via get_guide | — | Pending application |

### Component & Interaction
| Skill | Description | Applicable HYFE Areas | Planned Utilization | Invocation History | Artifacts | Status |
|-------|-------------|----------------------|---------------------|-------------------|-----------|--------|
| design/variant | Building 3+ purposeful variant directions | Component variants | Design exploration | Read via get_guide | — | Pending |
| design/explain-interface | Explaining how a web effect was built | Documentation | Build docs | Read via get_guide | — | Pending |
| design/threejs | Three.js skill map | Not using 3D | — | Read via get_guide | — | Not applicable |
| design/threejs-react-three-fiber | R3F Canvas props, hooks, pointer events | Not using 3D | — | Read via get_guide | — | Not applicable |
| design/interface-review | Change-scoped diff review, blast radius expansion | PR review | Interface review | Read via get_guide | — | Pending |
| design/break | Component stress-testing under worst-case scenarios | QA testing | Stress tests | Read via get_guide | — | Pending |

### Not applicable / Not available (documented)
- design/motion — stub only
- design/threejs / threejs-react-three-fiber — no 3D in Hyfe stack

---

## WEB MCP
| Capability | Status | Applicable HYFE Areas | Planned Utilization |
|------------|--------|----------------------|---------------------|
| mcp__WEB__search | ✅ Working (Exa provider) | Documentation research: React Router v8, Cloudflare Workers, Supabase SSR, shadcn, Tailwind v4 | Look up official docs during implementation |
| mcp__WEB__fetch | Available, not tested | Fetch web pages, PDFs | Research documentation |
| mcp__WEB__list_resources / list_prompts | Empty | — | — |

## CODELANG MCP
| Capability | Status | Applicable HYFE Areas | Planned Utilization |
|------------|--------|----------------------|---------------------|
| mcp__CODELANG__discover | ✅ Working (proxies through WEB/Exa) | Language reference lookups (TypeScript, Python) | Syntax/semantics reference |
| mcp__CODELANG__list_resources / list_prompts | Empty | — | — |

---

## PROJECT-SPECIFIC HYFE SKILLS

| Skill | Description | Invocation Requirement | Status |
|-------|-------------|----------------------|--------|
| hyfe-vertical-slice | End-to-end feature milestone: UI + server command + PostgreSQL/RLS + counterpart role + notifications + tests + verification | Invoke for every phase implementation | Not yet invoked |
| hyfe-db-security | Schema, RLS, RPC transaction audit before merging | Invoke for every schema/auth/access change | Not yet invoked |
| hyfe-ux-review | Accessibility, responsive, honest copy checks | Invoke for every UI implementation | Not yet invoked |
| hyfe-release-gate | Evidence-based launch/no-go, risks and rollback | Invoke before staging/production release | Not yet invoked |

---

## UTILIZATION SUMMARY

| Domain | Discovered | Read via get_guide | Applied | Pending application | Not applicable |
|--------|-----------|-------------------|---------|---------------------|----------------|
| Engineering skills | ~60 | ~55 | 3 | ~32 | ~20 |
| Design skills | ~30 | ~28 | 6 | ~14 | ~3 |
| WEB MCP | 2 tools | 1 working | 1 | 1 untested | 0 |
| CODELANG MCP | 1 tool | 1 working (proxied) | 1 | 0 | 0 |
| Project skills | 4 | 4 | 0 | 4 | 0 |

**Note:** Skills marked "Not applicable" refer to technologies not in the HYFE 2.0 stack (Go, Rust, Kotlin, C/C++, K8s, native mobile, 3D). Skills marked "Not available" returned stub content only. These are documented rather than silently ignored.
