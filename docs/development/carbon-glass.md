# Carbon Glass — internal workspace frontend

Carbon Glass is the shared authenticated workspace material and interaction system. The marketing landing and public guest presentation are separate; do not attach `.hyfe-carbon` to them. The normal motion signature is a local click-origin reflection on an enabled positive primary action. It acknowledges input only; actual action status must come from a server response.

## Compose, don't fork

- `app/design-system/carbon.css`: primitive → semantic theme → component recipe. Consume semantic `--carbon-*` tokens, not literal per-route colors. Respect forced colors and reduced motion.
- `app/design-system/press.ts`: wrapper-level delegated input acknowledgment. Attach to a private theme root once; keep portal roots in the same protected container. `data-carbon-press="off"` is the explicit exclusion, `data-carbon-variant="destructive"` for destructive material. Native click and submit behavior must not change.
- `app/components/ui/`: source-owned Button, native fields, feedback and confirmed receipts, typed value/progress presentation and Radix overlays. Preserve the real loader/action contract, including exact target, idempotency and version when present. A cancelled network request is not a rollback. Do not invent counts or completion.
- `app/components/patterns/`: semantic header/section/layout, route links, scoped collections and pagination, timeline/agenda. Query state is owned by the router and authoritative server results. One GET form per filter toolbar; no client sorting of an incomplete collection.
- `tests/fixtures/workspace/carbon-catalogue.html`: private development fixture (not a Worker route). Synthetic sample states compare an attention cockpit and queue/inspector using identical facts. `pnpm exec vite --config vite.workspace.config.ts` opens the independent harness; `pnpm exec playwright test --config playwright.workspace.config.ts` checks actual rendering and keyboard interactions.

## Review every screen

Use a task-specific layout. One primary enabled action per task context, secondary controls quiet, selected state indicated with text/contrast and a restrained accent, historical or read-only data neutral. Title/labels must identify the user's actual job. No decorative status dots, fake progress, fabricated success, or duplicate action controls. Choose a native form/field unless a reviewed library solves a real interaction better. Keep protected scope and authorized recovery when a gate closes. Every overlay must trap/restore focus when modal and stay within the isolated test workspace when in Lab.

Check populated, new/filtered empty, unknown/error, pending, denied/paused/stale and long content states as applicable, mobile/desktop, normal/reduced motion, keyboard, contrast and actual receipts. Qualify shared components in fixture tests, then ordinary authorized role workflows independently. Fixture pass does not establish real service acceptance. Avoid duplicate component implementations, unnecessary dependencies and broad changes to unrelated public styles. Review visual diffs and actual interaction; correct snapshots only when behavior and design are intentionally changed.
