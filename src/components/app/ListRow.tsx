import type { ReactNode } from "react"
import { ChevronRight } from "lucide-react"
import { Link } from "react-router"
import { cn } from "cn"

// The one navigable list row (ux-19): same padding, hover and trailing chevron
// everywhere, so every list reads and behaves the same way. Use inside a
// `<ul className={listClass}>`.
export const listClass = "border-border divide-border divide-y rounded-lg border"

export function ListRow({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  return (
    <Link
      to={to}
      className={cn(
        "group hover:bg-muted/60 flex items-center gap-3 p-3 text-sm transition-colors active:bg-muted",
        className
      )}
    >
      <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1">{children}</span>
      <ChevronRight className="text-muted-foreground size-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  )
}
