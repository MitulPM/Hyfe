# Tech Stack

Frontend-only, mock-data stack — no backend, no database, no real auth, no real payments, no real third-party API integrations (see [Product Idea](./Product%20Idea.md) for why). Every package here is picked to serve the [Style Guide](./Style%20Guide.md) direction and a specific page/feature in [Pages](./Pages.md) / [Features](./Features.md) — nothing added "just because it's installed."

## Core

| Layer | Choice | Why |
|---|---|---|
| Framework | **Vite + React 19 + TypeScript** | Purely client-side app, no server needed for a mock-data demo — Vite's dev speed and simple static-build output beats Next.js's server-oriented complexity here. Ships as a static site to Cloudflare Pages, which Mitul already knows. |
| Routing | **React Router v7** | File-free, explicit route config maps cleanly onto the ~40-page architecture in [Pages](./Pages.md), including nested layouts per role shell. |
| Styling | **Tailwind CSS v4** | Utility-first, pairs directly with shadcn's generated components, fastest path to the flat/minimal-structure look. |
| Component base (replaces "Watermelon UI") | **shadcn CLI + radix-ui** *(global)* | Accessible, unstyled Radix primitives + ownable, Tailwind-styled component code generated via shadcn. This is the 2026-standard pattern for exactly this kind of build — see the research comparison in the chat log. Full control over the high-contrast/fresh look, no fighting a preset design system. |
| Toasts | **sonner** *(global)* | System feedback (invite sent, event published, message sent) |
| Drawers/sheets | **vaul** *(global)* | Mobile-friendly bottom sheets — event quick-view, filter panels |
| Command palette | **cmdk** *(global)* | Fast cross-role search/jump (⌘K) — nice power-user polish touch, cheap to add given it's already installed |

## Polish layer (this is where "Maximal Polish" is actually implemented)

| Package | Used for |
|---|---|
| **motion** *(global, Framer Motion)* | Primary animation engine — page/route transitions, layout animations, hover/press micro-interactions. One animation engine only — gsap/animejs are in the global list but redundant with motion for a React app; skip them to avoid two overlapping animation systems. |
| **@formkit/auto-animate** *(global)* | Zero-config list animations — feed items appearing, roster updating, group cards forming |
| ~~magicui-cli~~ | Dropped — the CLI crashes unconditionally on a missing PostHog telemetry key, even on `--help`. Landing hero sections are hand-built with `motion`/`split-type`/`lenis` instead. See [Decision Log](./Decision%20Log.md). |
| **react-bits** *(global)* | Additional animated component accents for polish moments across dashboards |
| **canvas-confetti** *(global)* | Reserved for genuinely meaningful moments only — team fully formed, event's first sponsor, investor signup completes (see [Style Guide](./Style%20Guide.md) on not overusing this) |
| **lenis** *(global)* | Smooth scroll on the landing/marketing page |
| **split-type** *(global)* | Text-reveal animation for landing page headlines |

## Data & interaction utilities

| Package | Used for |
|---|---|
| **recharts** *(global)* | Organizer dashboard stats, investor ROI dashboard, recruiter analytics — every chart in [Features](./Features.md) |
| **fuse.js** *(global)* | Client-side fuzzy search over mock JSON — event search, talent directory search, no backend needed |
| **chroma-js** *(global)* | Generating the color scale for the 0-100 trust-score badge |
| **embla-carousel-react** *(global)* | Featured-events carousel on the landing page / dashboard |
| **reactflow** *(global, optional)* | A simple visual on the "How it works" page showing the participant → organizer → recruiter/investor value-chain mechanism |

## New additions (not in the global list, small and scoped)

| Package | Used for |
|---|---|
| **qrcode.react** | Generates the organizer's shareable investor QR code (see [Features](./Features.md) — Organizer outright innovation) |
| **zustand** *(only if React Context gets unwieldy)* | Lightweight mock-session state — active role, mock "logged in" profile. Start with plain React Context; reach for this only if prop-drilling becomes a real problem. |

## Explicitly excluded from the global list

Flagged during the earlier npm audit as scope-creep risks for this project's style direction and none map to a validated feature:

- **three.js / @react-three/\*, pixi.js, ogl, @paper-design/shaders, @splinetool/react-spline, @rive-app/canvas, p5, matter-js, roughjs, tweakpane, simplex-noise, tsparticles/react-tsparticles** — 3D/WebGL/creative-coding/physics libraries. None of this fits "Simple, Minimal Structure," and nothing in [Features](./Features.md) needs it.
- **gsap, animejs, swup, @barba/core, fitty** — redundant with `motion`/React Router's own transition handling, or built for non-SPA multi-page sites.
- **howler, lottie-react, photoswipe** — plausible one-off polish (a single loading animation, an image lightbox for the submission gallery) but not committed to upfront; add only if a specific screen genuinely calls for it during build, not by default.

## Decision

See [Decision Log](./Decision%20Log.md) for why Watermelon UI was dropped in favor of shadcn/ui, and why the heavier creative-coding packages were excluded.
