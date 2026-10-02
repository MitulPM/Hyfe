import type { DbData } from "@/lib/mock-data/seed"
import type { Event, Team } from "@/lib/mock-data/types"
import { formatDate } from "@/lib/format"
import { judgesWhoScored } from "@/lib/rules/leaderboard"

// The organizer's event workspace (p3-01 … p3-12, Product Plan v2 "packs"): the
// event's tools grouped under plain headings, each with a one-line status. Judging
// is opt-in, Sponsorships can be hidden, and Wrap-up unlocks once the event ends.

export type ToolGroupKey = "setup" | "people" | "communication" | "sponsorships" | "judging" | "wrap-up"

export interface ToolGroup {
  key: ToolGroupKey
  label: string
  blurb: string
  pages: { label: string; path: string }[]
}

export const TOOL_GROUPS: ToolGroup[] = [
  { key: "setup", label: "Setup", blurb: "Details, timeline, team rules and tools", pages: [{ label: "Details", path: "setup" }] },
  {
    key: "people",
    label: "People",
    blurb: "Registrants, teams and grouping",
    pages: [
      { label: "Roster", path: "people" },
      { label: "Teams", path: "people/teams" },
    ],
  },
  {
    key: "communication",
    label: "Communication",
    blurb: "Updates to registrants and reusable templates",
    pages: [
      { label: "Updates", path: "communication" },
      { label: "Templates", path: "communication/templates" },
    ],
  },
  { key: "sponsorships", label: "Sponsorships", blurb: "Packages, interest and your investor link", pages: [{ label: "Sponsorships", path: "sponsorships" }] },
  { key: "judging", label: "Judging", blurb: "Optional scoring and results", pages: [{ label: "Judging", path: "judging" }] },
  { key: "wrap-up", label: "Wrap-up", blurb: "The report for sponsors", pages: [{ label: "Report", path: "wrap-up" }] },
]

// Every former tab URL and where it lives now (p3-12).
export const LEGACY_TOOL_PATHS: Record<string, string> = {
  edit: "setup",
  "feed/compose": "communication",
  "auto-group": "people/teams",
  roster: "people",
  sponsors: "sponsorships",
  report: "wrap-up",
}

export const groupOfPath = (path: string): ToolGroup | undefined =>
  TOOL_GROUPS.find((g) => g.pages.some((p) => p.path === path || path.startsWith(`${p.path}/`)))

export const visibleGroups = (event: Event) => TOOL_GROUPS.filter((g) => !(g.key === "sponsorships" && event.sponsorshipsHidden))

export const wrapUpLocked = (event: Event) => event.status !== "past" && event.status !== "judging"

// ---------- team health (p3-10) ----------

const DAY = 86_400_000

export interface TeamHealth {
  belowMin: Team[]
  unteamedNearDeadline: string[] // registrants without a full team, when registration closes within 3 days
  closesAt?: string
}

export function teamHealth(d: Pick<DbData, "teams">, event: Event, now = Date.now()): TeamHealth {
  const teams = d.teams.filter((t) => t.eventId === event.id)
  const active = event.status === "registration-open" || event.status === "registration-closed" || event.status === "upcoming"
  const belowMin = active ? teams.filter((t) => t.members.length < event.teamSize.min) : []
  const closesIn = new Date(event.dates.regDeadline).getTime() - now
  const near = event.status === "registration-open" && closesIn > 0 && closesIn <= 3 * DAY
  const teamed = new Set(teams.filter((t) => t.status === "complete").flatMap((t) => t.members.map((m) => m.userId)))
  return {
    belowMin,
    unteamedNearDeadline: near ? event.registeredParticipantIds.filter((u) => !teamed.has(u)) : [],
    closesAt: near ? event.dates.regDeadline : undefined,
  }
}

// ---------- one-line status per group ----------

export function groupStatus(d: DbData, event: Event, key: ToolGroupKey): string {
  const teams = d.teams.filter((t) => t.eventId === event.id)
  switch (key) {
    case "setup":
      return `${formatDate(event.dates.start)} – ${formatDate(event.dates.end)} · teams of ${event.teamSize.min}–${event.teamSize.max}`
    case "people": {
      const teamed = new Set(teams.filter((t) => t.status === "complete").flatMap((t) => t.members.map((m) => m.userId)))
      const without = event.registeredParticipantIds.filter((u) => !teamed.has(u)).length
      return `${event.registeredParticipantIds.length}/${event.capacity} registered · ${without} without a full team`
    }
    case "communication": {
      const posts = d.broadcastItems.filter((b) => b.eventId === event.id).length
      return posts ? `${posts} update${posts === 1 ? "" : "s"} posted` : "Nothing posted yet"
    }
    case "sponsorships": {
      const mine = d.investments.filter((i) => i.eventId === event.id)
      const confirmed = mine.filter((i) => i.status === "confirmed").length
      const pending = mine.filter((i) => i.status === "interested").length
      return `${confirmed} confirmed${pending ? ` · ${pending} waiting on you` : ""}`
    }
    case "judging": {
      if (!event.judgingEnabled) return "Off — turn it on to score teams"
      const scores = d.judging.scores[event.id] ?? {}
      const scored = event.teams.filter((t) => judgesWhoScored(t, scores).length > 0).length
      return `${scored}/${event.teams.length} teams scored · results ${d.judging.published[event.id] ? "published" : "not published"}`
    }
    case "wrap-up":
      return wrapUpLocked(event) ? `Unlocks when the event ends, ${formatDate(event.dates.end)}` : "The report is ready to share"
  }
}
