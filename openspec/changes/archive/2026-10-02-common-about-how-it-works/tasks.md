# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Audit existing implementation against spec

- [x] 1.1 Confirm `src/pages/About.tsx` already states both required claims and renders the correct 4-node/3-edge diagram (it should, per Phase 1 build); note any drift
- [ ] 1.2 Verify diagram legibility under `.dark` (add the class to `<html>` temporarily in a scratch check, since no dark-mode toggle exists yet elsewhere in the app) — the node styles use CSS variables that should adapt automatically per `docs/Style Guide.md`, but this has not been visually confirmed before *(deferred to the end-of-build browser pass)*

## 2. Verification

- [x] 2.1 Run `npm run build` and confirm a clean TypeScript build
- [ ] 2.2 Playwright pass: load `/about`, screenshot in light mode and (via the `.dark` class check from 1.2) dark mode, confirm both narrative claims are present as text and the diagram's 4 nodes/3 edges are legible in both; confirm zero console errors *(deferred to the end-of-build browser pass)*
