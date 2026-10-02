// UI/UX audit harness: every route × role × viewport/theme. Writes screenshots and
// qa/report.json. Usage: node qa/audit.mjs [--headed] [--only=role]
import { chromium } from "playwright"
import AxeBuilder from "@axe-core/playwright"
import fs from "node:fs"

const BASE = process.env.BASE ?? "http://localhost:5173"
const headed = process.argv.includes("--headed")
const only = process.argv.find((a) => a.startsWith("--only="))?.split("=")[1]
const OUT = "qa/screenshots"
fs.mkdirSync(OUT, { recursive: true })

const VARIANTS = [
  { name: "desktop-light", viewport: { width: 1440, height: 900 }, colorScheme: "light", axe: true },
  { name: "desktop-dark", viewport: { width: 1440, height: 900 }, colorScheme: "dark" },
  { name: "mobile-light", viewport: { width: 390, height: 844 }, colorScheme: "light", mobile: true },
]

function routesFor(role, ids) {
  const r = {
    public: ["/", "/start", "/onboarding", "/about", `/invest/${ids.orgEvent}`, `/events/${ids.pastEvent}/report`, `/events/${ids.orgEvent}`],
    participant: ["/today", "/participant/feed", "/participant/my-team", `/participant/team-matching?eventId=${ids.unteamedEvent}`, `/participant/events/${ids.teamedEvent}/feed`, "/participant/history", "/participant/trust-score", "/inbox", "/notifications", "/profile/me", "/settings", "/search", `/events/${ids.unteamedEvent}`, `/projects/${ids.submission}`],
    organizer: ["/today", "/organizer/events", "/organizer/events/new", `/organizer/events/${ids.orgEvent}`, `/organizer/events/${ids.orgEvent}/setup`, `/organizer/events/${ids.orgEvent}/communication`, `/organizer/events/${ids.orgEvent}/people/teams`, `/organizer/events/${ids.orgEvent}/people`, `/organizer/events/${ids.orgEvent}/judging`, `/organizer/events/${ids.orgEvent}/sponsorships`, `/organizer/events/${ids.orgEvent}/wrap-up`, `/organizer/events/${ids.orgEvent}/communication/templates`, "/organizer/playbook", "/inbox"],
    recruiter: ["/today", "/recruiter/talent", `/recruiter/talent/${ids.candidate}`, "/recruiter/shortlist", "/recruiter/interviews", "/recruiter/talent/message?small=1", `/recruiter/judging/${ids.judgingEvent}`, "/inbox", `/company/recruiter-0`],
    investor: ["/today", "/investor/discover", `/investor/events/${ids.orgEvent}/sponsor`, `/investor/investments/${ids.activeInvestment}`, `/investor/investments/${ids.pastInvestment}/report`, "/investor/portfolio", "/inbox", `/company/investor-0`],
  }
  return r[role]
}

const slug = (route) => route.replace(/[/?=&]+/g, "_").replace(/^_/, "") || "home"

async function discoverIds(browser) {
  const ctx = await browser.newContext()
  const page = await ctx.newPage()
  await page.goto(BASE + "/")
  await page.waitForTimeout(800)
  const ids = await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem("hyfe:db")).state.data
    const org = d.organizerProfiles.find((o) => o.userId === "user-0")
    const teamed = (eid) => d.teams.some((t) => t.eventId === eid && t.members.some((m) => m.userId === "user-0"))
    const mine = d.events.filter((e) => e.registeredParticipantIds.includes("user-0"))
    return {
      orgEvent: org.eventsRun[0],
      pastEvent: d.events.find((e) => e.status === "past" && e.teams.length).id,
      judgingEvent: d.judgeInvitations.find((j) => j.recruiterId === "recruiter-0").eventId,
      unteamedEvent: mine.find((e) => !teamed(e.id) && e.status === "registration-open")?.id,
      teamedEvent: mine.find((e) => teamed(e.id))?.id,
      submission: d.submissions[0].id,
      candidate: d.recruiterProfiles[0].shortlist[0],
      activeInvestment: d.investments.find((i) => i.investorId === "investor-0" && i.status === "confirmed" && d.events.find((e) => e.id === i.eventId).status !== "past")?.id,
      pastInvestment: "investment-past-demo",
    }
  })
  await ctx.close()
  return ids
}

const browser = await chromium.launch({ headless: !headed, slowMo: headed ? 150 : 0 })
const ids = await discoverIds(browser)
const report = { ids, pages: [] }
const roles = ["public", "participant", "organizer", "recruiter", "investor"].filter((r) => !only || r === only)

for (const role of roles) {
  for (const v of VARIANTS) {
    const ctx = await browser.newContext({ viewport: v.viewport, colorScheme: v.colorScheme, isMobile: v.mobile, hasTouch: v.mobile, deviceScaleFactor: 1 })
    if (role !== "public") await ctx.addInitScript((r) => localStorage.setItem("hyfe:active-role", r), role)
    const page = await ctx.newPage()
    for (const route of routesFor(role, ids)) {
      const errors = []
      const onConsole = (m) => m.type() === "error" && errors.push(m.text().slice(0, 200))
      const onPageError = (e) => errors.push("pageerror: " + e.message.slice(0, 200))
      page.on("console", onConsole)
      page.on("pageerror", onPageError)
      await page.goto(BASE + route, { waitUntil: "networkidle" }).catch((e) => errors.push("nav: " + e.message))
      await page.waitForTimeout(700)
      const finalUrl = page.url().replace(BASE, "")
      const metrics = await page.evaluate(() => ({
        title: document.title,
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
        scrollWidth: document.documentElement.scrollWidth,
        height: document.documentElement.scrollHeight,
        interactive: document.querySelectorAll("main a, main button, main input, main select, main textarea, main [role=combobox]").length,
        brokenImages: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src.slice(0, 80)),
        h1: [...document.querySelectorAll("h1")].map((h) => h.textContent.trim()).slice(0, 3),
        smallTapTargets: [...document.querySelectorAll("a, button")].filter((el) => {
          const r = el.getBoundingClientRect()
          return r.width > 0 && r.height > 0 && (r.height < 32 || r.width < 32) && getComputedStyle(el).visibility !== "hidden"
        }).length,
      }))
      let axe = []
      if (v.axe) {
        const res = await new AxeBuilder({ page }).disableRules(["region"]).analyze().catch(() => ({ violations: [] }))
        axe = res.violations.map((x) => ({ id: x.id, impact: x.impact, n: x.nodes.length, sample: x.nodes[0]?.target?.join(" ") }))
      }
      const file = `${OUT}/${role}/${slug(route)}--${v.name}.png`
      fs.mkdirSync(`${OUT}/${role}`, { recursive: true })
      await page.screenshot({ path: file, fullPage: true })
      report.pages.push({ role, variant: v.name, route, finalUrl, errors, axe, ...metrics, file })
      page.off("console", onConsole)
      page.off("pageerror", onPageError)
      process.stdout.write(".")
    }
    await ctx.close()
  }
}
await browser.close()
fs.writeFileSync("qa/report.json", JSON.stringify(report, null, 2))
console.log("\nwrote", report.pages.length, "page captures")
