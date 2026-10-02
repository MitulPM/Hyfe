import type { Event } from "@/lib/mock-data/types"

// Investor focus areas and event themes are separate vocabularies, so the mapping is
// explicit (same approach as theme-skill-map.ts): which themes each focus area backs.
const FOCUS_THEMES: Record<string, string[]> = {
  Fintech: ["Fintech"],
  Healthtech: ["HealthTech"],
  Climate: ["Climate"],
  EdTech: ["EdTech", "Campus"],
  "Developer Tools": ["Open Source"],
  Gaming: [],
  "Social Impact": ["AI for Good", "Accessibility", "EdTech for Tier-3"],
  Web3: ["Web3"],
  "Consumer Apps": ["Smart Mobility", "Campus"],
  Robotics: ["Smart Mobility"],
}

// How many of the investor's focus areas an event's theme falls under.
export function focusFit(event: Pick<Event, "theme">, focusAreas: string[]): number {
  return focusAreas.filter((area) => (FOCUS_THEMES[area] ?? [area]).some((t) => event.theme.toLowerCase().includes(t.toLowerCase()))).length
}
