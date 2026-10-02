import type { ReactNode } from "react"
import { Link } from "react-router"
import { cn } from "cn"

interface StatBlockProps {
  label: string
  value: ReactNode
  hint?: ReactNode
  to?: string
  // The one number on a page that needs action gets the accent.
  emphasis?: boolean
}

export function StatBlock({ label, value, hint, to, emphasis }: StatBlockProps) {
  const body = (
    <>
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className={cn("text-2xl font-semibold tracking-tight", emphasis && "text-foreground")}>
        {emphasis ? <span className="bg-primary text-primary-foreground rounded px-1.5">{value}</span> : value}
      </p>
      {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
    </>
  )
  const base = "flex flex-col gap-1 rounded-lg border border-border p-4"
  return to ? (
    <Link to={to} className={cn(base, "hover:border-foreground/30 active:translate-y-px")}>
      {body}
    </Link>
  ) : (
    <div className={base}>{body}</div>
  )
}
