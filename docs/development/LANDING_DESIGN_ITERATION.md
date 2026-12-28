# Hyfe landing — Neon Circuit design iteration

## Reference audit

Two text-source passes were requested for the supplied 51 URLs; the second collected headings deeper in each page. Five endpoints were unavailable (Offbrand, Read.cv, Godly, Awwwards and Land-book). Browser inspection was separately attempted for Blood, Gamma, Lovable, Linear, Raycast, Vercel, Resend, Rive, Spline, Lusion and Bruno Simon. Some animations did not load in the cloud browser and some stepped scrolls did not reach the footer. This is not a claim of twice-scrolled visual acceptance for every reference.

- Blood: meaningful controls next to working examples, compact explanation and explicit maturity.
- Linear, Cursor, Railway, Attio, Huly, Supabase, Clerk, Warp, Mintlify, Vercel and Cal: concrete product artifacts and workflow sequences rather than decorative icon-card stacks.
- Raycast and Resend: restrained black compositions with concentrated lighting, recognizable artifacts and a direct action; contrast and a coherent journey provide premium character.
- Gamma, Lovable, Bolt, v0, Framer, Pitch, Figma, ElevenLabs, Runway and Superhuman: start with a clear value proposition or input, then show differentiated outcomes, product control and proof. Hyfe does not have verified customer logos, testimonials or growth metrics, so no invented social proof.
- Rive, Spline, Lusion, Active Theory, Bruno Simon, Studio Freight: visual interaction as a subject; fallbacks are essential (several 3D sites returned blank/loading visuals in the cloud browser). No scroll-jacking or loading gate.
- Nothing, Apple, Stripe, Arc, Midjourney, Perplexity, Cosmos and Layers: focused storytelling and distinct product identity; reserve high contrast for the dominant object/action. Arc's current homepage is a farewell, not a new-product sales reference.
- Landing.love, Lapa Ninja, Landingfolio, Siteinspire, Minimal Gallery, One Page Love, Supahero and SaaS Landing Page: categorized section and hero inspiration; not a mandate to duplicate designs.

## Twenty design-plan revision decisions

The following is a sequence of distinct design decisions, not 20 claims of shipped visual variations.

01. Reject the inherited dark-green-and-paper palette; make black the actual stage.
02. Reject oversized green text as the principal brand treatment; reserve acid lime for actions, energy and live states.
03. Replace static banner photography with a live sculptural subject.
04. Shape the subject as stacked glass layers, flowing ribbons and an illuminated core: individual effort converging into a shared event.
05. Replace arbitrary motion with directional light moving toward the core and gentle pointer response.
06. Preserve readable content during loading and graphics failure; provide a real procedural DOM/CSS scene, not a static image.
07. Constrain hero copy to a concise offer and two truthful actions. Name hackathons in the headline.
08. Use asymmetry and strong negative space; art should not sit beneath body text.
09. Make mobile a different composition: headline and actions first, art below; no tiny desktop shrink.
10. Put a tangible product interaction immediately after the hero, not a manifesto of generic claims.
11. Retain the existing real state machine for the example walk-through; style as a dark workspace rather than hallucinate a dashboard.
12. Carry the event record through participant, team, submission and review; retain explicit simulated data.
13. Make organizers a distinct narrative beat with a focused event operations artifact.
14. Replace disconnected role cards and repeated tabs with an event-centric network and a selected role's three steps.
15. Give project outcomes a visual treatment of their own, with the sample evidence clearly identified rather than a fake testimonial.
16. Explain privacy via specific choices and boundaries, not an unsupported security badge or blanket promise.
17. Give FAQ and footer a more functional role; keep the final CTA direct and preserve all legal routes.
18. Use GSAP ScrollTrigger for scoped reveal and scrubbed depth; no native-scroll replacement, no animated essential text hidden on first paint.
19. Use native WebGL/Three plus a custom GLSL energy material; cap resolution, stop offscreen, honor reduced motion and dispose resources.
20. Require deployed visual inspection, desktop interactions, responsive/keyboard checks when available, and a second corrective code pass; remain explicit about unverified parts.

## Acceptance gates
- Hero is rendered from geometry and light; no static hero assets, even in WebGL fallback.
- Primary CTA leads to published event discovery; secondary action opens the interactive demo.
- Example actions have no real data side effects; reset and role selectors remain functional.
- Real-time effects are decorative to screen readers, respect reduced motion and stop offscreen.
- Correct MIME, clean build, no overflow at target desktop/phone widths, no broken navigation, no fabricated adoption data.
- Qualification distinguishes browser-observed WebGL, CSS fallback, mobile emulation and local tests.

Reference framework: [GSAP matchMedia](https://gsap.com/docs/v3/GSAP/gsap.matchMedia%28%29/), [ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/), and [Three.js material guide](https://threejs.org/manual/pages/materials.html).

## Implemented feedback loop

- First deployed pass: CSS geometry rendered in the cloud browser. The browser's WebGL context creation was explicitly denied by its graphics backend. The page did not show a static asset. The user's example was exercised through registration, team creation and submission to review, and the recruiter node activated correctly. Pause/resume worked in a clean tab.
- Critique: initially cached pre-deployment HTML referred to deleted asset paths, and the CSS ribbon ends looked detached; role connector lines visually crossed the center wordmark.
- Corrective pass: HTML no-store header, explicit title/description, connected procedural ribbons, wordmark above connectors, pointer-reactive CSS scene, WebGL capability preflight (avoid unnecessary code download), and independent desktop/mobile plus actual WebGL-render qualification on CI.
- The browser used for the local visual review could not create WebGL; the shader path is not considered verified until the dedicated runner checks it. The 20 decisions are planning revisions, not a claim that twenty separate deployed designs were tested.

- Owner's real-device feedback: the 3D object was right but brightened too much after 3–4 seconds. Reduced exposure, light intensity and emissive power, kept geometry unchanged, and added a gentle handoff from the fallback to the real render. Actual post-fix owner-device appearance remains to verify.

- The first separate CI run passed reduced motion and the actual WebGL render test (including screenshot evidence); its combined desktop/phone test timed out waiting for first-load hydration on a cold Vite dev server. The next gate exercises the prebuilt Worker, separates viewports and adds a screenshot-based brightness measurement across the owner-reported startup interval.

- Navigation pass: sticky low-contrast header, proper mobile disclosure, Escape/focus recovery and anchor offsets. Compressed the lifecycle bridge so the interactive workspace appears sooner. Dedicated phone test records a compact public-only visual preview; the WebGL test records its actual four-second frame for review.

- Qualification of commit 6a64ed2740fc112f4b242303c26308324e03ad8a: all four prebuilt-worker browser tests passed; 1200×800 actual WebGL canvas bright-pixel fraction 3.996% at startup and 4.188% after four seconds (weighted sRGB luminance above 210). No shader errors; this proves bounded brightness in the software Chromium test renderer, not identical appearance on every GPU. Browser artifacts: https://github.com/MitulPM/Hyfe/actions/runs/52322350733/artifacts/18061406880

- The final visual preview of 49b1aeac2b6fea517e543cafcce64a5ca3dd4b97 passed all four browser tests. Desktop and phone WebGL screenshots were inspected. Although overall bright-pixel area was stable (3.990% → 4.214%), the top glass plate still had a wide pale highlight. Material-only refinement further reduces white reflection, using tinted specular reflections and less clearcoat; geometry and navigation remain unchanged. The brightness guard now has an 8% bright-pixel limit and 2.5 percentage-point drift limit.

## Owner correction — permanent renderer choice

The owner preferred the initial live CSS glass sculpture, not the WebGL scene that loaded after it. This preference supersedes the WebGL hero direction. The CSS 3D geometry now remains in the DOM from SSR through hydration and indefinitely; there is no fallback-to-WebGL replacement and no static image. Its pointer response, GSAP scroll depth, pause/resume and reduced motion remain. Removed the unused WebGL implementation and Three dependencies from the active application; the previously qualified WebGL experiments remain recoverable in Git history. Browser acceptance now explicitly verifies the same four-layer sculpture after four seconds and no 3D engine requests.
