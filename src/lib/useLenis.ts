import { useEffect } from "react"
import Lenis from "lenis"

// Smooth scroll, scoped to whichever page mounts it — per docs/Style Guide.md
// this is deliberately just the landing/marketing page, not the whole app.
export function useLenis() {
  useEffect(() => {
    // Smooth scrolling is motion: skip it for people who ask for less.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const lenis = new Lenis()
    function raf(time: number) {
      lenis.raf(time)
      frame = requestAnimationFrame(raf)
    }
    let frame = requestAnimationFrame(raf)
    return () => {
      cancelAnimationFrame(frame)
      lenis.destroy()
    }
  }, [])
}
