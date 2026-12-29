# Hyfe performance qualification

Baseline: live main `5337a7a`, Chrome Lighthouse 13.9.1, Ubuntu hosted runner, two cold runs per page/form factor, repeated baseline runs 52356046109 and 52356667820. Scores vary with network and CPU; lab results are not field INP. Private authenticated pages are not SEO-indexable by design.

| Public page | Mobile performance | Desktop performance | Accessibility | Best practices | SEO |
|---|---:|---:|---:|---:|---:|
| Landing | 92–99 | 99–100 | 100 | 100 | 100 |
| Login | 99 | 100 | 95 | 100 | 82 |
| Events | 95–96 | 99–100 | 96 | 100 | 82 |

Measured: landing mobile one cold run TBT 299ms; event server response 456–947ms; external Google font stylesheet estimated render-blocking 720–800ms on mobile; 23–29 KiB unused compressed global stylesheet; missing titles and descriptions login/events. The first events report parser failed on hierarchical Lighthouse diagnostics, then rerun recovered actual scores. No authenticated live account or real-user field telemetry was available.

## Candidate changes
- Self-host and preload the same licensed Inter family; remove external font CSS/DNS/TLS. Split route styles and remove superseded landing CSS instead of delivering the whole design system to every visitor. Retain real interactive demo styling, approved sculpture geometry and localized automatic lighting. Defer GSAP scroll work until scroll intent; eliminate title displacement on hydration; coalesce pointer updates per frame.
- Versioned assets receive immutable browser caching; private HTML, route data and action responses remain no-store. Smaller decorative discovery image retains source and does not change landing art. Document titles and descriptions corrected; private route robots noindex retained.
- Request-local (AsyncLocalStorage) GET/HEAD coalescing of verified Supabase identity/full profile and client; no cross-request identity cache, no POST memo, no weakening of RLS/role checks or consent boundaries. Explicit isolated concurrency tests and exact query budget tests. Scoped screens retrieve only needed collections; unauthorized organizer list skipped.
- Intent prefetch instead of blanket private-page preloading; immediate active navigation/loading state; router forms retain native no-JS enhancement and avoid whole-page reloads after hydration. No optimistic false success. Anonymous discovery streams actual results with honest pending and error states; authenticated reads wait before headers for cookie refresh integrity. Removed unused registration aggregate from published discovery select.
- Exact same production Lighthouse conditions are re-run only after Cloudflare production check succeeds. Use full reports rather than rounding away variation. Measure actual click-to-shell and result-ready timings separately with Chrome; fixture checks verify slow-path loading and client form semantics, not real signed-in latency.

### Production asset consistency
PR #9 production qualification passed the exact Cloudflare deployment check, but the second desktop Lighthouse sample received three 404s for two hashed root JS/CSS files. Its accessibility/best-practices scores of 96 were therefore a real deployment-coherence failure (default browser button background with missing CSS), not a valid all-100 claim. Mobile discovery was 82/100 on two samples, with 730.5/0 ms TBT and 613/525 ms document server response. 473 ms and 293 ms long tasks were unattributable in the first run. These measurements do not establish a specific application-code cause for all mobile variance. Add a bounded stable manifest/asset preflight with explicit failure logging and fail Lighthouse qualification on missing build assets; retain raw measurements. Dynamic HTML is explicitly no-store. Keep the existing landing sculpture unchanged.
