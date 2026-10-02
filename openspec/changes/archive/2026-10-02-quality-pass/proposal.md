# Proposal

## Why
Critique 00 §F–I and STATUS.md W8: bundle size, accessibility, motion preferences, consistency and code hygiene, once the surfaces had stabilised.

## What Changes
- **Performance:** every page outside the shell is a lazily loaded route chunk with a skeleton fallback. The route transition is a CSS animation instead of an animation library. The main bundle went from 1.3 MB to 480 kB (150 kB gzipped).
- **Dependencies:** removed four unused ones (vaul, react-day-picker, react-hook-form, @hookform/resolvers). The `cn` package stays: it's the class-name utility the UI components use.
- **Accessibility and motion:**
  - Lime text links (which failed contrast on white) became foreground links.
  - Lenis smooth scroll, confetti and every CSS animation respect reduced motion.
  - Time-relative UI reads "now" through a `useNow()` hook rather than during render.
- **Resilience and print:** event covers fall back to a local pattern when the image service is unreachable. App chrome is hidden when printing, so reports print cleanly.
- **Consistency:** the last card-stack page (Search) is flattened, no data tables remain (every list is responsive rows), and stale `openspec/changes/...` comment paths now point at the archive or specs.
