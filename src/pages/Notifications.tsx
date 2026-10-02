import { BellOff } from "lucide-react"
import { Link } from "react-router"
import { cn } from "cn"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { Button } from "@/components/ui/button"
import { markAllNotificationsRead, markNotificationRead } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import { formatRelative } from "@/lib/format"
import type { Notification, NotificationType } from "@/lib/mock-data"
import { useViewer } from "@/lib/viewer"
import { useNow } from "@/lib/use-now"

const TYPE_LABEL: Record<NotificationType, string> = {
  invite: "Invite",
  team: "Team",
  deadline: "Deadline",
  broadcast: "Update",
  results: "Results",
  interest: "Interest",
  sponsorship: "Sponsorship",
  interview: "Interview",
  judging: "Judging",
  report: "Report",
  message: "Message",
}

const DAY_MS = 86_400_000

// See docs/Page Specs - Common.md ("Notifications center") and
// openspec/specs/common/notifications-center. Every notification is created by
// someone's action (src/lib/db/actions.ts) and links to where to act on it. Only the
// acting viewer's notifications show.
export function Notifications() {
  const { notifications } = useData()
  const { userId } = useViewer()
  const now = useNow()

  const items = notifications
    .filter((n) => n.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const unread = items.filter((n) => !n.read).length
  const cutoff = now - DAY_MS
  const recent = items.filter((n) => new Date(n.createdAt).getTime() >= cutoff)
  const earlier = items.filter((n) => new Date(n.createdAt).getTime() < cutoff)

  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <PageHeader
        title="Notifications"
        description={unread ? `${unread} unread` : "You're all caught up."}
        actions={
          unread > 0 && (
            <Button variant="outline" size="sm" onClick={() => markAllNotificationsRead(userId)}>
              Mark all as read
            </Button>
          )
        }
      />
      {items.length === 0 ? (
        <EmptyState icon={BellOff} title="No notifications yet" description="Invites, replies and updates from your events will show up here." />
      ) : (
        <>
          {recent.length > 0 && <NotificationList title="Last 24 hours" items={recent} />}
          {earlier.length > 0 && <NotificationList title="Earlier" items={earlier} />}
        </>
      )}
    </div>
  )
}

function NotificationList({ title, items }: { title: string; items: Notification[] }) {
  return (
    <Section title={title}>
      <ul className="border-border divide-border divide-y rounded-lg border">
        {items.map((n) => (
          <li key={n.id}>
            <Link
              to={n.linkTo}
              onClick={() => markNotificationRead(n.id)}
              className="hover:bg-muted/60 flex items-start gap-3 p-3 transition-colors"
            >
              <span
                className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-primary")}
                role={n.read ? undefined : "img"}
                aria-label={n.read ? undefined : "Unread"}
              />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className={cn("text-sm", n.read ? "text-muted-foreground" : "font-medium")}>{n.message}</span>
                <span className="text-muted-foreground text-xs">
                  {TYPE_LABEL[n.type]} · {formatRelative(n.createdAt)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  )
}
