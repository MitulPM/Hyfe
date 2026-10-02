import { useEffect, useRef } from "react"
import { animate, stagger } from "motion"
import SplitType from "split-type"

interface SplitHeadingProps {
  as?: "h1" | "h2"
  text: string
  className?: string
}

// Word-by-word reveal for hero headlines — the one deliberately showy
// animation on the Landing page. See docs/Style Guide.md ("maximal polish").
export function SplitHeading({ as: Tag = "h1", text, className }: SplitHeadingProps) {
  const ref = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (!ref.current) return
    const split = new SplitType(ref.current, { types: "words" })
    animate(
      split.words ?? [],
      { opacity: [0, 1], y: [16, 0] },
      { duration: 0.5, delay: stagger(0.06) }
    )
    return () => split.revert()
  }, [])

  return (
    <Tag ref={ref} className={className}>
      {text}
    </Tag>
  )
}
