import confetti from "canvas-confetti"

// Reserved for the three moments the Style Guide names: a team fully forms, an
// event gets its first sponsor, an investor completes QR signup. Skipped for
// anyone who prefers reduced motion.
export function celebrate() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
  void confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } })
}
