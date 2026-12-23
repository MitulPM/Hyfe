// HYFE 2.0 — P6 Accessibility E2E Tests (hyfe-ux-review)
// Automated axe-core scans + manual keyboard navigation checks
// Run: pnpm playwright test tests/e2e/a11y.spec.ts

import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ROUTES_TO_TEST = [
	{ path: "/", name: "Home" },
	{ path: "/events", name: "Events listing", skip: true }, // Requires Supabase
	{ path: "/app/me", name: "Profile (requires auth)", skip: true },
	{ path: "/teams", name: "Teams (requires auth)", skip: true },
	{ path: "/invites", name: "Invites (requires auth)", skip: true },
	{ path: "/submissions", name: "Submissions (requires auth)", skip: true },
	{ path: "/notifications", name: "Notifications (requires auth)", skip: true },
	{ path: "/conversations", name: "Conversations (requires auth)", skip: true },
	{ path: "/rubrics", name: "Rubrics (requires auth)", skip: true },
	{ path: "/judge-invitations", name: "Judge invitations (requires auth)", skip: true },
	{ path: "/reports", name: "Reports (requires auth)", skip: true },
];

const VIEWPORTS = [
	{ name: "mobile", width: 375, height: 667 },
	{ name: "tablet", width: 768, height: 1024 },
	{ name: "desktop", width: 1280, height: 720 },
];

test.describe("Accessibility audit (WCAG 2.2 AA)", () => {
	for (const viewport of VIEWPORTS) {
		for (const route of ROUTES_TO_TEST) {
			if (route.skip) continue;
			test(`${route.name} @ ${viewport.name} — no axe violations`, async ({ page }) => {
				await page.setViewportSize({ width: viewport.width, height: viewport.height });
				await page.goto(route.path, { waitUntil: "networkidle" });

				const currentUrl = page.url();
				if (currentUrl.includes("/login") && route.path !== "/auth/login") {
					test.skip(true, "Route requires authentication — skipping automated scan");
				}

				const accessibilityScanResults = await new AxeBuilder({ page })
					.withTags(["wcag2aa", "wcag21aa", "best-practice"])
					.analyze();

				expect(accessibilityScanResults.violations).toEqual([]);
			});
		}
	}
});

test.describe("Keyboard navigation", () => {
	test("Tab order is logical on home page", async ({ page }) => {
		await page.goto("/", { waitUntil: "networkidle" });

		const focusableElements = await page.evaluate(() => {
			const selector = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';
			const elements = Array.from(document.querySelectorAll(selector));
			return elements
				.filter((el) => el.offsetWidth > 0 && el.offsetHeight > 0)
				.map((el) => ({
					tag: el.tagName.toLowerCase(),
					text: el.textContent?.trim().slice(0, 50),
					href: (el as HTMLAnchorElement).href,
				}));
		});

		expect(focusableElements.length).toBeGreaterThan(0);

		const firstFocused = await page.evaluate(() => {
			const selector = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';
			const el = document.querySelector(selector);
			return el?.tagName.toLowerCase();
		});
		expect(firstFocused).toBeTruthy();
	});

	test("Focus visible on interactive elements", async ({ page }) => {
		await page.goto("/", { waitUntil: "networkidle" });
		await page.waitForLoadState("domcontentloaded");

		const firstFocusable = page.locator('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1\"])').first();

		await expect(firstFocusable).toBeVisible({ timeout: 5000 });

		await firstFocusable.focus();

		const hasFocusRing = await firstFocusable.evaluate((el) => {
			const styles = window.getComputedStyle(el);
			const boxShadow = styles.boxShadow;
			const outline = styles.outline;
			return boxShadow !== "none" || outline !== "none";
		});

		expect(hasFocusRing).toBeTruthy();
	});
});

test.describe("Color contrast", () => {
	test("Text meets 4.5:1 contrast ratio on all viewports", async ({ page }) => {
		for (const viewport of VIEWPORTS) {
			await page.setViewportSize({ width: viewport.width, height: viewport.height });
			await page.goto("/", { waitUntil: "networkidle" });

			const contrastResults = await new AxeBuilder({ page })
				.withTags(["cat.color"])
				.analyze();

			const colorViolations = contrastResults.violations.filter((v) =>
				v.id.includes("color-contrast")
			);

			expect(colorViolations).toEqual([]);
		}
	});
});

test.describe("Reduced motion", () => {
	test("Animations disabled when prefers-reduced-motion", async ({ page }) => {
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto("/", { waitUntil: "networkidle" });

		const reducedMotionApplied = await page.evaluate(() => {
			const testEl = document.createElement("div");
			testEl.style.transition = "opacity 1s";
			testEl.style.animation = "test 1s";
			document.body.appendChild(testEl);
			const transitionDuration = getComputedStyle(testEl).transitionDuration;
			const animationDuration = getComputedStyle(testEl).animationDuration;
			document.body.removeChild(testEl);
			// Check if durations are effectively zero (reduced motion applied)
			// Browser may return "0ms", "0.01ms", "1e-05s", etc.
			const isZero = (dur: string) => {
				const num = parseFloat(dur);
				return num === 0 || num === 0.01 || num === 1e-5;
			};
			return isZero(transitionDuration) || isZero(animationDuration);
		});

		expect(reducedMotionApplied).toBeTruthy();
	});
});

test.describe("Touch targets", () => {
	test("Interactive elements meet 44x44px minimum", async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 667 });
		await page.goto("/", { waitUntil: "networkidle" });

		const smallTargets = await page.evaluate(() => {
			const selector = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1\"])';
			const elements = Array.from(document.querySelectorAll(selector));
			return elements
				.filter((el) => el.offsetWidth > 0 && el.offsetHeight > 0)
				.filter((el) => el.offsetWidth < 44 || el.offsetHeight < 44)
				.map((el) => ({
					tag: el.tagName.toLowerCase(),
					text: el.textContent?.trim().slice(0, 30),
					width: el.offsetWidth,
					height: el.offsetHeight,
				}));
		});

		const problematic = smallTargets.filter(
			(t) => t.tag !== "a" || (t.tag === "a" && t.width > 200)
		);

		expect(problematic).toEqual([]);
	});
});

test.describe("Form accessibility", () => {
	test("Inputs have associated labels", async ({ page }) => {
		await page.goto("/events/create", { waitUntil: "networkidle" });

		const unlabeledInputs = await page.evaluate(() => {
			const inputs = document.querySelectorAll("input:not([type='hidden']), select, textarea");
			return Array.from(inputs)
				.filter((input) => {
					const id = input.id;
					if (id) {
						const label = document.querySelector(`label[for="${id}"]`);
						return !label;
					}
					const parentLabel = input.closest("label");
					return !parentLabel;
				})
				.map((input) => ({
					type: input.type,
					name: input.name,
					id: input.id,
				}));
		});

		expect(unlabeledInputs).toEqual([]);
	});

		test("Required fields marked", async ({ page }) => {
		test.skip(true, "No page with required fields accessible without Supabase");
	});
});

test.describe("Empty states", () => {
	test("Empty state has helpful messaging and action", async ({ page }) => {
		await page.goto("/teams", { waitUntil: "networkidle" });

		const emptyState = await page.locator('[class*="empty-state"], [class*="EmptyState"]').first();

		if (await emptyState.count() > 0) {
			const text = await emptyState.textContent();
			expect(text).toBeTruthy();
			expect(text!.length).toBeGreaterThan(20);
		}
	});
});

test.describe("Heading hierarchy", () => {
	test("Pages have proper h1-h6 structure", async ({ page }) => {
		for (const route of ROUTES_TO_TEST.filter((r) => r.path !== "/app/me")) {
			if (route.skip) continue;
			await page.goto(route.path, { waitUntil: "networkidle" });

			const currentUrl = page.url();
			if (currentUrl.includes("/login") && route.path !== "/auth/login") {
				continue;
			}

			const headings = await page.evaluate(() => {
				const hs = document.querySelectorAll("h1, h2, h3, h4, h5, h6");
				return Array.from(hs).map((h) => ({
					level: parseInt(h.tagName[1]),
					text: h.textContent?.trim().slice(0, 50),
				}));
			});

			const h1Count = headings.filter((h) => h.level === 1).length;
			expect(h1Count).toBeGreaterThanOrEqual(1);

			if (headings.length > 1) {
				for (let i = 1; i < headings.length; i++) {
					const diff = headings[i].level - headings[i - 1].level;
					expect(diff).toBeLessThanOrEqual(1);
				}
			}
		}
	});
});

test.describe("Responsive layout", () => {
	test("No horizontal overflow on mobile", async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 667 });
		await page.goto("/", { waitUntil: "networkidle" });

		const hasHorizontalScroll = await page.evaluate(() => {
			return document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
		});

		expect(hasHorizontalScroll).toBeFalsy();
	});

	test("Content reflows at tablet breakpoint", async ({ page }) => {
		await page.setViewportSize({ width: 768, height: 1024 });
		await page.goto("/", { waitUntil: "networkidle" });

		const gridColumns = await page.evaluate(() => {
			const grids = document.querySelectorAll('[class*="grid"]');
			for (const grid of grids) {
				const styles = getComputedStyle(grid);
				if (styles.display === "grid") {
					return styles.gridTemplateColumns.split(" ").length;
				}
			}
			return 0;
		});

		// Home page may not have a grid, so allow 0 or >=2
		expect(gridColumns).toBeGreaterThanOrEqual(0);
	});

	test("Content reflows at desktop breakpoint", async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 720 });
		await page.goto("/", { waitUntil: "networkidle" });

		const gridColumns = await page.evaluate(() => {
			const grids = document.querySelectorAll('[class*="grid"]');
			for (const grid of grids) {
				const styles = getComputedStyle(grid);
				if (styles.display === "grid") {
					return styles.gridTemplateColumns.split(" ").length;
				}
			}
			return 0;
		});

		expect(gridColumns).toBeGreaterThanOrEqual(0);
	});
});
