import type { CityTier, Event } from "@/lib/mock-data"
import { themeMatchesSkills } from "./theme-skill-map"

export type MatchReason = "skill" | "city" | "tier" | "online" | "none"

export interface RankedEvent {
  event: Event
  reason: MatchReason
}

interface Viewer {
  city: string
  cityTier: CityTier
  skills: string[]
}

// Tiered ranking (not a blended score) — see design.md: online events + exact-city
// matches first, same-cityTier matches next, everything else last; skill-theme
// matches sort first within each tier. Nothing is excluded, only reordered.
export function rankEvents(viewer: Viewer, events: Event[]): RankedEvent[] {
  const eligible = events.filter((e) => e.status === "upcoming" || e.status === "registration-open")

  function tier(event: Event): number {
    if (event.mode === "online") return 1
    if (event.city === viewer.city) return 1
    if (event.cityTier === viewer.cityTier) return 2
    return 3
  }

  function reason(event: Event): MatchReason {
    if (themeMatchesSkills(event.theme, viewer.skills)) return "skill"
    if (event.mode === "online") return "online"
    if (event.city === viewer.city) return "city"
    if (event.cityTier === viewer.cityTier) return "tier"
    return "none"
  }

  return eligible
    .map((event) => ({ event, t: tier(event), skillMatch: themeMatchesSkills(event.theme, viewer.skills) }))
    .sort((a, b) => {
      if (a.t !== b.t) return a.t - b.t
      if (a.skillMatch !== b.skillMatch) return a.skillMatch ? -1 : 1
      return 0
    })
    .map(({ event }) => ({ event, reason: reason(event) }))
}

// Spec's empty-feed fallback: if nothing ranks above a minimal relevance threshold
// (i.e. every result has no location or skill match), fall back to online +
// registration-open events instead of showing a feed that's technically non-empty
// but entirely irrelevant.
export function rankEventsWithFallback(viewer: Viewer, events: Event[]): RankedEvent[] {
  const ranked = rankEvents(viewer, events)
  const hasRelevant = ranked.some((r) => r.reason !== "none")
  if (hasRelevant || ranked.length === 0) return ranked
  return events
    .filter((e) => e.mode === "online" && e.status === "registration-open")
    .map((event) => ({ event, reason: "online" as const }))
}
