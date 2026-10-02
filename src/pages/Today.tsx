import { CheckCircle2 } from "lucide-react"
import { Link } from "react-router"
import { cn } from "cn"
import { ListRow, listClass } from "@/components/app/ListRow"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { Button } from "@/components/ui/button"
import { useData } from "@/lib/db/store"
import { formatRelative } from "@/lib/format"
import { useLastVisit } from "@/lib/last-visit"
import type { Role } from "@/lib/mock-data"
import { todayItems } from "@/lib/today"
import { useNow } from "@/lib/use-now"
import { useViewer } from "@/lib/viewer"
import { AtAGlance } from "./AtAGlance"

const CALM: Record<Role, { text: string; to: string; label: string }> = {
  participant: { text: "Nothing needs you right now.", to: "/participant/feed", label: "Browse events" },
  organizer: { text: "Nothing needs you right now.", to: "/organizer/events", label: "Your events" },
  recruiter: { text: "Nothing needs you right now.", to: "/recruiter/talent", label: "Browse talent" },
  investor: { text: "Nothing needs you right now.", to: "/investor/discover", label: "Discover events" },
}

// Today (p2-01 … p2-06, Product Plan v2 "action layer"): what needs you, newest
// first, each item one click from where it's resolved; then what changed since
// the last visit; then the role's standing context. When nothing is pending it
// says so plainly — no manufactured urgency.
export function Today() {
  const { role, userId, user } = useViewer()
  const data = useData()
  const now = useNow()
  const activeRole = role ?? "participant"
  const since = useLastVisit(activeRole, userId)
  const items = todayItems(data, activeRole, userId, since, now)
  const changes = data.notifications
    .filter((n) => n.userId === userId && n.createdAt > since)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5)
  const firstName = user?.name.split(" ")[0]
  const calm = CALM[activeRole]

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title={`Hi${firstName ? `, ${firstName}` : ""}`}
        documentTitle="Today"
        description={items.length ? `${items.length} thing${items.length === 1 ? "" : "s"} need${items.length === 1 ? "s" : ""} you.` : calm.text}
      />

      <Section title="Needs you">
        {items.length === 0 ? (
          <div className="border-border flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
            <span className="text-muted-foreground flex items-center gap-2 text-sm">
              <CheckCircle2 className="size-4" /> You're all caught up.
            </span>
            <Link to={calm.to} className="text-sm font-medium underline-offset-4 hover:underline">
              {calm.label} →
            </Link>
          </div>
        ) : (
          <ul className={listClass} data-testid="today-items">
            {items.map((item, i) => {
              const isNew = item.at > since
              return (
                <li key={item.id}>
                  <ListRow to={item.to}>
                    <span className="flex min-w-0 items-start gap-2">
                      <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", isNew ? "bg-primary" : "bg-transparent")} aria-label={isNew ? "New" : undefined} />
                      <span className="flex min-w-0 flex-col">
                        <span className={cn(i === 0 && "font-medium")}>{item.title}</span>
                        {item.detail && <span className="text-muted-foreground truncate">{item.detail}</span>}
                      </span>
                    </span>
                    {i === 0 ? (
                      <Button size="sm" asChild>
                        <span>{item.action}</span>
                      </Button>
                    ) : (
                      <span className="text-muted-foreground shrink-0 text-xs">{item.action} →</span>
                    )}
                  </ListRow>
                </li>
              )
            })}
          </ul>
        )}
      </Section>

      {changes.length > 0 && (
        <Section title="Since your last visit" actions={<Link to="/notifications" className="text-sm font-medium underline-offset-4 hover:underline">All activity →</Link>}>
          <ul className={listClass}>
            {changes.map((n) => (
              <li key={n.id}>
                <ListRow to={n.linkTo}>
                  <span>{n.message}</span>
                  <span className="text-muted-foreground shrink-0 text-xs">{formatRelative(n.createdAt)}</span>
                </ListRow>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <AtAGlance role={activeRole} />
    </div>
  )
}
