import { visibilityOf } from "@/lib/visibility"
import Fuse from "fuse.js"
import { getUser, type ExperienceLevel, type ParticipantProfile } from "@/lib/mock-data"
import { bestHackathon } from "@/lib/talent-signals"

export type OutcomeFilter = "placed" | "won"
export type TalentSort = "trust" | "placement" | "name"

export interface TalentFilters {
  city?: string
  smallCities?: boolean // tier 3/4/5 only — the region Hyfe exists to surface
  skills?: string[]
  skillMatch?: "any" | "all"
  experience?: ExperienceLevel
  outcome?: OutcomeFilter
  scoreMin?: number
  scoreMax?: number
  eventId?: string
  q?: string
  sort?: TalentSort
}

const OUTCOME_RANK: Record<string, number> = { Winner: 0, "Runner-up": 1, Finalist: 2, Participant: 3 }

// Pure filter: AND across categories; skills match any or all (the recruiter's
// choice). Shared by the directory and the mass-message composer, which re-derives
// the same set from the same query string. See openspec/specs/recruiter/talent-directory.
export function filterTalent(participants: ParticipantProfile[], filters: TalentFilters): ParticipantProfile[] {
  return participants.filter((p) => {
    const user = getUser(p.userId)
    if (filters.city && user?.city !== filters.city) return false
    if (filters.smallCities && (user?.cityTier ?? 1) < 3) return false
    if (filters.skills && filters.skills.length > 0) {
      const has = (s: string) => p.skills.includes(s)
      if (filters.skillMatch === "all" ? !filters.skills.every(has) : !filters.skills.some(has)) return false
    }
    if (filters.experience && p.experienceLevel !== filters.experience) return false
    if (filters.outcome) {
      const best = OUTCOME_RANK[bestHackathon(p)?.outcome ?? ""] ?? 9
      if (filters.outcome === "won" ? best !== 0 : best > 2) return false
    }
    if (filters.scoreMin !== undefined && p.trustScore.overallScore < filters.scoreMin) return false
    if (filters.scoreMax !== undefined && p.trustScore.overallScore > filters.scoreMax) return false
    if (filters.eventId && !p.pastHackathons.some((h) => h.eventId === filters.eventId)) return false
    return true
  })
}

function parseScore(value: string | null): number | undefined {
  if (value === null || value === "") return undefined
  const n = Number(value)
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : undefined
}

export function parseTalentFilters(params: URLSearchParams): TalentFilters {
  return {
    city: params.get("city") ?? undefined,
    smallCities: params.get("small") === "1" || undefined,
    skills: params.getAll("skill"),
    skillMatch: params.get("match") === "all" ? "all" : "any",
    experience: (params.get("exp") as ExperienceLevel | null) ?? undefined,
    outcome: (params.get("outcome") as OutcomeFilter | null) ?? undefined,
    scoreMin: parseScore(params.get("scoreMin")),
    scoreMax: parseScore(params.get("scoreMax")),
    eventId: params.get("eventId") ?? undefined,
    q: params.get("q") ?? undefined,
    sort: (params.get("sort") as TalentSort | null) ?? undefined,
  }
}

export function hasActiveTalentFilters(filters: TalentFilters): boolean {
  return Boolean(
    filters.city ||
      filters.smallCities ||
      filters.skills?.length ||
      filters.experience ||
      filters.outcome ||
      filters.scoreMin !== undefined ||
      filters.scoreMax !== undefined ||
      filters.eventId ||
      filters.q
  )
}

// min > max is a contradiction the UI flags rather than silently returning nobody.
export function scoreRangeError(filters: TalentFilters): string | null {
  if (filters.scoreMin !== undefined && filters.scoreMax !== undefined && filters.scoreMin > filters.scoreMax) {
    return "Minimum trust is higher than the maximum."
  }
  return null
}

// Structured filters, then free-text fuzzy search over the survivors, then sort
// (text relevance wins when there's a query).
export function resolveTalent(participants: ParticipantProfile[], filters: TalentFilters): ParticipantProfile[] {
  // Only people who chose to be discoverable appear (p4b-04).
  const structured = filterTalent(participants.filter((p) => visibilityOf(p).discoverable), filters)
  if (filters.q) {
    const fuse = new Fuse(
      structured.map((p) => ({ profile: p, name: getUser(p.userId)?.name ?? "", skills: p.skills })),
      { keys: ["name", "skills"], threshold: 0.35 }
    )
    return fuse.search(filters.q).map((r) => r.item.profile)
  }
  const sort = filters.sort ?? "trust"
  return [...structured].sort((a, b) =>
    sort === "name"
      ? (getUser(a.userId)?.name ?? "").localeCompare(getUser(b.userId)?.name ?? "")
      : sort === "placement"
        ? (OUTCOME_RANK[bestHackathon(a)?.outcome ?? ""] ?? 9) - (OUTCOME_RANK[bestHackathon(b)?.outcome ?? ""] ?? 9) ||
          b.trustScore.overallScore - a.trustScore.overallScore
        : b.trustScore.overallScore - a.trustScore.overallScore
  )
}
