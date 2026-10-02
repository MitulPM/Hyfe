import { chromium } from "playwright"
const b = await chromium.launch()
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
await ctx.addInitScript(() => localStorage.setItem("hyfe:active-role", "recruiter"))
const p = await ctx.newPage()
for (const route of ["/recruiter/talent", "/dashboard"]) {
  await p.goto("http://localhost:5199" + route); await p.waitForTimeout(900)
  const small = await p.evaluate(() => [...document.querySelectorAll("a, button")].map((el) => { const r = el.getBoundingClientRect(); return { t: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30), h: Math.round(r.height), w: Math.round(r.width), m: matchMedia("(pointer: coarse)").matches } }).filter((x) => x.h > 0 && (x.h < 32 || x.w < 32)))
  console.log(route, small.length, JSON.stringify(small.slice(0, 12)))
}
await b.close()
