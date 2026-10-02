import { useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { cn } from "cn"
import { formatRelative } from "@/lib/format"
import { resolveTemplate } from "@/lib/broadcast/resolve-template"
import { useData } from "@/lib/db/store"
import { getEvent, getUser, type BroadcastItem } from "@/lib/mock-data"

interface BroadcastFeedItemProps {
  item: BroadcastItem
  viewerUserId: string
}

function TimerCountdown({ endsAt }: { endsAt: string }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(interval)
  }, [])
  const remainingMs = new Date(endsAt).getTime() - now
  if (remainingMs <= 0) return <span className="font-medium">Ended</span>
  const totalSeconds = Math.floor(remainingMs / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return (
    <span className="font-mono font-medium">
      {String(hours).padStart(2, "0")}:{String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
    </span>
  )
}

// The single place that knows how to render a BroadcastItem — shared between the
// organizer composer's feed history and the participant read-side viewer, so the
// two can never visually diverge. See openspec/specs/organizer/broadcast-feed-composer.
export function BroadcastFeedItem({ item, viewerUserId }: BroadcastFeedItemProps) {
  const { teams } = useData()
  const author = getUser(item.authorId)
  const viewer = getUser(viewerUserId)
  const event = getEvent(item.eventId)
  // The group card's own team, checked for the viewer — not "the viewer's first team
  // anywhere", which could belong to a different event.
  const isViewersGroup =
    item.type === "group" &&
    teams.some((t) => t.id === item.teamId && t.members.some((m) => m.userId === viewerUserId))

  return (
    <article
      className={cn(
        "flex flex-col gap-2 rounded-lg border p-4",
        isViewersGroup ? "border-primary bg-primary/5" : "border-border"
      )}
    >
        <div className="flex items-center gap-2">
          {isViewersGroup && <Badge>YOUR GROUP</Badge>}
          <span className="text-muted-foreground text-xs">
            {author?.name} · <time dateTime={item.createdAt}>{formatRelative(item.createdAt)}</time>
          </span>
        </div>

        {item.type === "text" && <p className="text-sm">{item.content}</p>}

        {item.type === "template" && (
          <p className="text-sm">
            {resolveTemplate(item.content, { name: viewer?.name ?? "there", eventTitle: event?.title ?? "" })}
          </p>
        )}

        {(item.type === "doc" || item.type === "photo") && (
          <div>
            <p className="text-sm">{item.content}</p>
            {item.attachmentUrl && (
              <a
                href={item.attachmentUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-medium underline underline-offset-4"
              >
                {item.type === "photo" ? "View photo" : "View document"}
              </a>
            )}
          </div>
        )}

        {item.type === "group" && <p className="text-sm">{item.content}</p>}

        {item.type === "timer" && (
          <div className="flex items-center gap-2 text-sm">
            <span>{item.content}:</span>
            {item.timerEndsAt && <TimerCountdown endsAt={item.timerEndsAt} />}
          </div>
        )}
    </article>
  )
}
