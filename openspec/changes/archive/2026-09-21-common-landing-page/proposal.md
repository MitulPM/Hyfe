# Proposal

## Why

The landing page is the only page a logged-out visitor sees, and per `docs/Page Specs - Common.md` it carries the job of making the 4-role value chain legible fast. It already has a working Phase 1 implementation (`src/pages/Landing.tsx`), but it was never formalized as an OpenSpec capability, so there's no precise, testable contract for its behavior — this proposal writes that contract, sharpening the existing page spec's looser layout bullets into exact, verifiable requirements, and correcting one stale reference (the page spec still names `magicui-cli`, which `docs/Decision Log.md` records as dropped for being broken; the hero is hand-built with `motion`/`split-type`/`lenis`).

## What Changes

- Formalizes the hero section's word-by-word reveal behavior, the "who are you" 4-card section, the featured-events carousel, and the footer as precise, testable requirements.
- Corrects the animation-library reference from `magicui-cli` (dropped) to the actually-used `motion`/`split-type`/`lenis` stack.
- Specifies exact click-through targets (role cards → Role Entry, event card → read-only Event Detail, footer → About) that the current page spec left implicit.

## Capabilities

### New Capabilities
- `common/landing-page`: the logged-out marketing page — hero, role-selection cards, featured-events carousel, footer.

### Modified Capabilities
(none)

## Impact

- `src/pages/Landing.tsx` (existing file, behavior sharpened/verified against this spec rather than rewritten from scratch unless a gap is found).
- No data model changes; reads `Event[]` from `src/lib/mock-data` as-is.
