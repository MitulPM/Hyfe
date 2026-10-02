// Maps each seeded event theme (docs/Data Model.md pools) to the skills it's most
// relevant to. A literal substring match between theme text and skill tags would
// almost never fire (e.g. "Fintech for Bharat" shares no text with "Backend") — this
// is the "keyword-overlap" design.md refers to: a small, explicit, human-curated map
// rather than a fuzzy/NLP match, acceptable per that design's stated risk trade-off.
export const THEME_SKILL_MAP: Record<string, string[]> = {
  "Fintech for Bharat": ["Backend", "Data Science", "Product"],
  "AI for Good": ["ML/AI", "Data Science"],
  "Climate Resilience Hack": ["Data Science", "Product", "Embedded"],
  "Campus Innovation Sprint": ["Product", "Frontend"],
  "Open Source Weekend": ["Backend", "DevOps"],
  "HealthTech Build-a-thon": ["ML/AI", "Data Science", "Mobile"],
  "EdTech for Tier-3 India": ["Frontend", "Mobile", "Product"],
  "Smart Mobility Challenge": ["Embedded", "AR/VR", "ML/AI"],
  "Web3 Builders Camp": ["Blockchain", "Backend"],
  "Accessibility Hack": ["Frontend", "Design", "Mobile"],
}

export function themeMatchesSkills(theme: string, skills: string[]): boolean {
  const relevant = THEME_SKILL_MAP[theme] ?? []
  return relevant.some((skill) => skills.includes(skill))
}
