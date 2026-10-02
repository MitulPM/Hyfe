import { cn } from "cn"
import { statusLabel } from "@/lib/format"

// Statuses are neutral labels with a colored dot (Style Guide: the lime accent is
// for the one thing that needs you). `attention` marks a state that needs the
// viewer's action, and only that gets the accent fill.
const DOT: Record<string, string> = {
  "registration-open": "bg-success",
  live: "bg-success",
  confirmed: "bg-success",
  scheduled: "bg-success",
  complete: "bg-success",
  accepted: "bg-success",
  published: "bg-success",
  judging: "bg-warning",
  forming: "bg-warning",
  interested: "bg-warning",
  requested: "bg-warning",
  pending: "bg-warning",
  draft: "bg-warning",
  upcoming: "bg-foreground/40",
}

export function StatusBadge({ status, attention = false, className }: { status: string; attention?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        attention ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground",
        className
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", attention ? "bg-primary-foreground" : (DOT[status] ?? "bg-muted-foreground"))} />
      {statusLabel(status)}
    </span>
  )
}
