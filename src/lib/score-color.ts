import chroma from "chroma-js"

// Red → amber → green across the 0-100 trust score range (docs/Tech Stack.md),
// adjusted per theme until it clears WCAG AA (4.5:1) against the page background.
// Returned as CSS light-dark(), which follows the root color-scheme the theme sets.
const scale = chroma.scale(["#e5484d", "#f5a30a", "#46a758"]).domain([0, 50, 100])
const LIGHT_BG = "#fdfdfd"
const DARK_BG = "#0a0a0a"

function readable(color: chroma.Color, bg: string, darken: boolean) {
  let c = color
  for (let i = 0; i < 20 && chroma.contrast(c, bg) < 4.5; i++) c = darken ? c.darken(0.2) : c.brighten(0.2)
  return c.hex()
}

const cache = new Map<number, string>()

export function scoreColor(score: number) {
  const key = Math.round(score)
  const hit = cache.get(key)
  if (hit) return hit
  const base = scale(key)
  const value = `light-dark(${readable(base, LIGHT_BG, true)}, ${readable(base, DARK_BG, false)})`
  cache.set(key, value)
  return value
}
