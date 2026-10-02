import type { ReactNode } from "react"

// Keeps a long form's primary action in reach (critique 03 §1).
export function FormActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="border-border bg-background/95 sticky bottom-20 z-20 -mx-1 flex flex-wrap items-center gap-2 rounded-xl border p-3 backdrop-blur md:bottom-4">
      {children}
    </div>
  )
}
