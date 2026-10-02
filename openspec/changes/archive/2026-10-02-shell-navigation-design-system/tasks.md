# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Design primitives and tokens
- [x] 1.1 `--success`/`--warning` tokens (light and dark). Button press state. Skeleton component.
- [x] 1.2 `src/components/app/`: PageHeader, Section, StatBlock, EmptyState, StatusBadge, PageSkeleton, ConfirmDialog, `celebrate()`.
- [x] 1.3 Theme provider (system default) and a toggle in the user menu and Settings.

## 2. Shell and navigation
- [x] 2.1 `src/lib/nav.ts`: per-role destinations with badge sources.
- [x] 2.2 DashboardLayout: sidebar, header (palette trigger, bell, theme), mobile bottom bar plus "More" sheet, route transition, first-visit skeleton, hash scrolling.
- [x] 2.3 Command palette as a dialog with a shared open state, role-aware items and a ⌘K hint.
- [x] 2.4 The mode switch navigates to `/dashboard`.

## 3. Routes and guards
- [x] 3.1 `RequireRole` across the role areas.
- [x] 3.2 `OrganizerEventLayout` (owner guard, header, switcher, tabs). `/organizer/events` list page.
- [x] 3.3 `/projects/:id` (the old path redirects). Public `/events/:id/report`. Organizer share links point there.
- [x] 3.4 Fix the cross-role links: the organizer feed link on Event Detail, the recruiter "View project", the dashboard → event hub link.

## 4. Sweep
- [x] 4.1 Raw status badges → StatusBadge. Amber → warning tokens.
- [x] 4.2 `npm run build` and lint are clean. Tick STATUS and log in the Decision Log.
