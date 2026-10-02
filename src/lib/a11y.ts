import type { KeyboardEvent } from "react"

// Arrow keys move between the options of a hand-built radio group and select the
// one they land on, the way native radios behave (p7-02).
export function radioGroupKeys(e: KeyboardEvent<HTMLElement>) {
  const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"]
  if (!keys.includes(e.key)) return
  const radios = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]:not([disabled])')]
  const current = radios.indexOf(document.activeElement as HTMLElement)
  if (current < 0) return
  e.preventDefault()
  const next =
    e.key === "Home" ? 0 : e.key === "End" ? radios.length - 1 : (current + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + radios.length) % radios.length
  radios[next].focus()
  radios[next].click()
}
