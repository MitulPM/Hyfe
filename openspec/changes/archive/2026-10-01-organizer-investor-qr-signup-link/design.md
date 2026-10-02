# Design

## Context

See `proposal.md` - Why. This is the one route in the app designed to be entered by someone with zero prior session — every other route either lives under `BareLayout` pre-role-selection (Landing, Role Entry, Onboarding) or `DashboardLayout` post-role-selection. This route must handle "no session," "has a session but as the wrong role," and "already an investor" as three distinct entry states.

## Goals / Non-Goals

- Goal: the QR code encodes a real, working absolute URL (including origin) so it's actually scannable from a phone camera outside the running app's own browser tab.
- Non-goal: real email verification, duplicate-firm detection, or any actual identity/fraud check on signup — this is a mocked, frictionless signup by design, matching `docs/Product Idea.md`'s frontend-only scope.

## Decisions

**`qrcode.react`'s `QRCodeSVG` component, not a canvas/PNG.** Renders crisply at any size without a canvas-export step; `docs/Tech Stack.md` already names `qrcode.react` for exactly this use.

**Origin resolution via `window.location.origin`.** The QR/link must work when shared outside the tab, so the URL is built as `${window.location.origin}/invest/${eventId}?ref=organizer` at render time rather than a relative path baked in at build time — this keeps it correct across local dev and whatever host it's eventually deployed to (`docs/CLAUDE.md`'s "done" criteria mentions Cloudflare Pages) without a config value to maintain.

**"Already has a session but as participant/organizer/recruiter" case.** Per the spec, only an *investor* session is auto-recognized and skips the form. A participant/organizer/recruiter scanning the QR (plausible — they might be forwarding it to someone) sees the normal signup form; the system does not attempt to also grant them an investor role, since that would conflate identities in a way `docs/Decision Log.md`'s "don't merge participants and organizers" reasoning argues against by extension — a person is one role at a time in a given flow, switched deliberately, never silently multiplexed.

## Risks / Trade-offs

- [Risk] `window.location.origin` in local dev produces a `localhost` URL that isn't actually scannable from a phone. → Mitigation: acceptable for a demo (the copy-link path still works for showing the mechanic in a screen-share or on the same machine); note this explicitly in the case-study write-up rather than solving deploy-environment QR testing.

## Migration Plan

N/A — new page, new generation control on an existing page. Router stub replaced in this change.
