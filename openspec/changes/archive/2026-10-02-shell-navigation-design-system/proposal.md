# Proposal

## Why

Critique 00 §B and §F, and critique 01 #1:
- No role has primary navigation. Inbox, Create Event, the Template Library, the organizer's events list, the event feed and History are unreachable. The organizer dashboard doesn't link to its own event hub.
- Any role can open any other role's routes. Owner checks exist on only 2 of 9 organizer routes.
- Several links cross into another role's area (recruiter → `/participant/submissions/:id`, the organizer's sponsor report → an organizer URL).
- Visually, the Style Guide's motion layer is missing: route transitions, skeletons and press states. Dark mode has tokens but no toggle, and raw status enums show as UI text.

Grounded in `docs/Pages.md` ("same skeleton, role-aware") and `docs/Style Guide.md` (Structure, Motion).

## What Changes

Decisions with Mitul (Decision Log, 2026-10):
- **Shell:** a left sidebar on desktop and a bottom bar on mobile (the role's top four destinations, with "More" opening a sheet for the rest). Count badges on Inbox and other actionable items.
- **Organizer event area:** every `/organizer/events/:id/*` page shares an event header (title, status, event switcher, Edit, View public page) and a tab row: Overview · Feed · Teams · Roster · Judging · Sponsors · Report. The sidebar holds org-level items only: Home, My events, Templates, Playbook, Inbox.
- **New `/organizer/events` list page:** the organizer's events with status and key counts, plus a Create action.
- **Guards:** `RequireRole` for role areas, and an event-owner check in the event layout.
- **Mode switch:** switching participant ↔ organizer navigates to the dashboard.
- **Role-neutral routes:**
  - `/projects/:id` for submissions. The old participant path redirects to it.
  - `/events/:id/report` is a public sponsor report with no login (Mitul's call), showing aggregate numbers only.
- **Command palette:** a Radix dialog, opened by ⌘K or the header Search button, with role-aware destinations and a live index.
- **Design primitives** in `src/components/app/`: PageHeader (which also sets `document.title`), Section, StatBlock, EmptyState, StatusBadge, skeletons, ConfirmDialog, and a `celebrate()` confetti helper that respects reduced motion.
- **Route transitions** with reduced-motion fallbacks. A first-visit route skeleton through the `useResource` seam. Press states on buttons. `--success`/`--warning` tokens. A theme toggle that follows the system by default (Mitul's call).
- Status badges use `statusLabel` everywhere. Hash links scroll to their anchor.

## Capabilities

### New Capabilities
- `common/app-navigation`: the per-role navigation, guards, organizer event area, role-neutral routes, palette, theme and transitions.

## Impact

- **New:**
  - `src/components/app/*`
  - `src/layouts/OrganizerEventLayout.tsx`
  - `src/pages/OrganizerEvents.tsx`
  - `src/pages/PublicEventReport.tsx`
  - `src/lib/nav.ts`
  - `src/components/ui/skeleton.tsx`
- **Changed:**
  - `DashboardLayout.tsx`, `router.tsx`, `App.tsx`, `index.css`, `CommandPalette.tsx`
  - the button component
  - pages with raw status badges or cross-role links
