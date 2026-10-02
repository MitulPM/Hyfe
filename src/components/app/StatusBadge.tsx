import { Badge } from "@/components/ui/badge"
import { statusLabel } from "@/lib/format"

// Statuses that mean "something is happening / needs attention" get the accent;
// finished or closed states stay quiet.
const ACTIVE = new Set(["registration-open", "live", "judging", "requested", "interested", "forming", "pending"])
const DONE = new Set(["past", "declined", "withdrawn", "registration-closed"])

export function StatusBadge({ status }: { status: string }) {
  const variant = ACTIVE.has(status) ? "default" : DONE.has(status) ? "outline" : "secondary"
  return <Badge variant={variant}>{statusLabel(status)}</Badge>
}
