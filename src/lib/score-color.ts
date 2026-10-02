import chroma from "chroma-js"

// Red → lime → green across the 0-100 trust score range. See docs/Tech Stack.md.
const scale = chroma.scale(["#e5484d", "#f5d90a", "#8fd14f"]).domain([0, 50, 100])

export function scoreColor(score: number) {
  return scale(score).hex()
}
