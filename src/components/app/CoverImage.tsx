import { useState } from "react"

// Covers come from an external image service; offline or blocked, the page shows
// a neutral pattern instead of a broken image.
const FALLBACK =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='800' height='400'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#d9f99d'/><stop offset='1' stop-color='#e5e5e5'/></linearGradient></defs><rect width='800' height='400' fill='url(#g)'/></svg>`
  )

export function CoverImage({ src, className }: { src: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  return <img src={failed ? FALLBACK : src} alt="" className={className} loading="lazy" onError={() => setFailed(true)} />
}
