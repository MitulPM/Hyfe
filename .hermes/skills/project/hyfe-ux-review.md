---
name: hyfe-ux-review
category: project
description: Accessibility, responsive, honest copy checks for every UI implementation
---

# hyfe-ux-review

**Purpose:** Ensure every UI implementation meets accessibility, responsiveness, and copy quality standards.

**When to invoke:** For every new route, component, or UI change that users interact with.

**Accessibility checklist (WCAG 2.2 AA):**
1. **Semantic HTML** — Proper heading hierarchy (h1-h6), landmarks, lists, buttons
2. **Focus management** — Visible focus rings, logical tab order, no focus traps
3. **Keyboard navigation** — All interactive elements reachable and operable via keyboard
4. **ARIA** — Live regions for dynamic content, labels for icon-only buttons, roles
5. **Color contrast** — 4.5:1 normal text, 3:1 large text/UI components (OKLCH measured)
6. **Text sizing** — Relative units (rem), no fixed px for text, 200% zoom support
7. **Reduced motion** — `prefers-reduced-motion` respected, animations optional
8. **Form accessibility** — Labels, error announcements, required indicators, autocomplete
9. **Error handling** — Accessible error messages, inline validation, recovery guidance
10. **Loading states** — Skeleton loaders, progress indicators, not just spinners
11. **Empty states** — Helpful messaging, clear next action, not blank screens

**Responsive design checklist:**
1. **Breakpoints** — Mobile (<640px), tablet (640-1024px), desktop (>1024px)
2. **Touch targets** — Min 44x44px, adequate spacing
3. **Viewport** — No horizontal scroll, content reflows
4. **Typography** — Fluid type scale (clamp), readable line lengths
5. **Navigation** — Collapsible on mobile, accessible drawer

**Honest copy checklist:**
1. **No AI slop** — Remove "seamless," "effortless," "unlock," "revolutionary," etc.
2. **Specific over generic** — "Create team" not "Get started"
3. **Error messages** — What happened, why, what to do next
4. **Empty states** — Why empty, what action to take
5. **Button labels** — Verb-first, descriptive ("Register for event" not "Submit")
6. **No false claims** — No "AI-powered," "verified," "guaranteed" without evidence

**Verification:**
- Keyboard-only navigation test
- Screen reader spot-check (NVDA/VoiceOver)
- axe-core automated scan
- Mobile viewport test (Chrome DevTools device toolbar)
- Color contrast measurement (OKLCH)
- Copy review against AI slop detector
- Decision log entry with evidence
