# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Implement
- [x] 1.1 Add a tiny ThemeProvider + useTheme in src/lib/theme.tsx; set the class from an inline script in index.html
- [x] 1.2 Swap next-themes imports (App, ThemeToggle, Settings, sonner) and remove the dependency

## 2. Verify
- [x] 2.1 `npm run build` clean; re-run `qa/audit.mjs` for the affected routes and inspect the screenshots
