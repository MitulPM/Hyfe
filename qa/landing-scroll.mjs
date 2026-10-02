import { chromium } from "playwright"
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
await p.goto("http://localhost:5199/")
for (let y = 0; y < 4000; y += 400) { await p.mouse.wheel(0, 400); await p.waitForTimeout(150) }
await p.waitForTimeout(800)
await p.screenshot({ path: "qa/screenshots/public/landing-scrolled.png", fullPage: true })
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "dark" })
await ctx.addInitScript(() => localStorage.setItem("hyfe:active-role", "organizer"))
const d = await ctx.newPage()
await d.goto("http://localhost:5199/organizer/events/event-6/judging"); await d.waitForTimeout(900)
await d.screenshot({ path: "qa/screenshots/organizer/judging-dark-check.png", fullPage: true })
await b.close()
