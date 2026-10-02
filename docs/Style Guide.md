# Style Guide

Direction: **High Contrast · Fresh · Modern · Simple · Minimal Structure · Maximal Polish**

The tension to hold: the *layout* should be plain and unfussy (few colors, flat hierarchy, generous whitespace, no decorative chrome) while the *motion and micro-interaction layer* is where the polish lives. Structure earns its keep by being invisible; polish earns its keep by being felt.

## Color

- Base: near-black (`#0a0a0a`) on near-white (`#fafafa`) — true high contrast, not soft grays. Dark mode inverts the same pair, not a separate muddy palette.
- One bold accent color, used sparingly and consistently for primary actions and key signals (e.g. trust-score badges, "YOUR GROUP" tags, live timers). Candidate: an electric lime/green — reads as energetic and "fresh," differentiates from the generic SaaS blue every hackathon platform in the research already uses (Devpost, HackerEarth, Unstop all lean blue/purple).
- No secondary/tertiary accent colors beyond one warning/error red and one success green for system feedback (toasts, form validation). Resist adding "just one more" brand color.

## Typography

- One geometric/grotesk sans-serif family across the whole product (e.g. Inter or a Geist-style font) — no serif, no display font for headlines. Modern and minimal means restraint here, not variety.
- Hierarchy comes from weight and size jumps, not color. Headlines: bold, tight letter-spacing, large scale jumps between H1/H2/body — this is where "fresh/modern" shows up cheaply and consistently.

## Structure

- Flat layouts by default: avoid card-in-card nesting. Use whitespace to separate sections, not borders/dividers, unless a border is doing real work (e.g. table rows).
- Every persona's dashboard shell shares the exact same layout skeleton (nav position, content width, spacing scale) — see [Pages](./Pages.md). Minimal structure also means: build the skeleton once.
- Rounded corners: pick one radius scale and use it everywhere (components, cards, buttons, inputs) — no mixing sharp and pill-shaped elements.

## Motion (where "maximal polish" actually lives)

- Every interactive element gets a deliberate hover/press state — no default browser affordances left unstyled.
- Page and state transitions are animated (route change, list item enter/exit, modal/drawer open) — nothing should "pop" in the demo.
- Reserve celebratory motion (confetti, bigger animated moments) for genuinely meaningful events: a team fully forms, an event gets its first sponsor, an investor completes signup via QR. Overusing it cheapens it.
- Loading states are designed, not blank — skeleton states, not spinners, wherever a list/card is loading mock data.

See [Tech Stack](./Tech%20Stack.md) for which libraries implement each of these principles.
