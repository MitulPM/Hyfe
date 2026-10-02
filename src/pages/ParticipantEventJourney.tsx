import { useEffect, useState } from "react"
import { Check, ExternalLink, Link2, Trophy, Users } from "lucide-react"
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { cn } from "cn"
import { ConfirmDialog } from "@/components/app/ConfirmDialog"
import { EmptyState } from "@/components/app/EmptyState"
import { ListRow, listClass } from "@/components/app/ListRow"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { StatusBadge } from "@/components/app/StatusBadge"
import { BroadcastFeedItem } from "@/components/broadcast/BroadcastFeedItem"
import { RequestCard } from "@/components/inbox/RequestCard"
import { TeamSection } from "@/components/journey/TeamSection"
import { SafetyTips } from "@/components/participant/SafetyTips"
import { Button } from "@/components/ui/button"
import { copyText } from "@/lib/clipboard"
import { cancelRegistration, createSubmission, publishProject, submitProject } from "@/lib/db/actions"
import { useData, type DbData } from "@/lib/db/store"
import { formatDate, formatDateTime } from "@/lib/format"
import { openInvitesFor } from "@/lib/inbox"
import {
  canSubmit,
  journeyContext,
  milestones,
  nextAction,
  registrationCancellable,
  submissionChecklist,
  teamsCanForm,
  type JourneyContext,
  type Milestone,
} from "@/lib/journey"
import { rankEventsWithFallback } from "@/lib/matching/rank-events"
import { useNow } from "@/lib/use-now"
import { useViewer } from "@/lib/viewer"

// One page per event a participant is in (p4-01, Product Plan v2 "event journey"):
// where they are (milestones), the one thing to do next, and everything for the
// event in sections — team, project, updates, results — instead of four pages.
export function ParticipantEventJourney() {
  const { id = "" } = useParams()
  const { userId, user, participant } = useViewer()
  const data = useData()
  const navigate = useNavigate()
  const { hash } = useLocation()
  const ctx = journeyContext(data, id, userId)

  // Section links (#team, #project …) scroll once the page has rendered.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" })
  }, [hash])

  if (!ctx) return <EmptyState title="Event not found" />
  if (!ctx.registered && !ctx.team) return <Navigate to={`/events/${id}`} replace />
  const { event, team } = ctx
  const steps = milestones(ctx)
  const next = nextAction(data, ctx, userId)

  function startProject() {
    if (!team) return
    const subId = createSubmission(team.id, event.id, `${team.name}'s project`)
    navigate(`/projects/${subId}?edit=1`)
  }

  const suggested =
    user && participant
      ? rankEventsWithFallback({ city: user.city, cityTier: user.cityTier, skills: participant.skills }, data.events)
          .filter(({ event: e }) => e.id !== event.id && !e.registeredParticipantIds.includes(userId))
          .slice(0, 3)
      : []

  return (
    <div className="flex max-w-3xl flex-col gap-10">
      <div className="flex flex-col gap-5">
        <PageHeader
          title={event.title}
          back={{ to: "/participant/events", label: "My events" }}
          description={
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <StatusBadge status={event.status} />
              {event.mode === "online" ? "Online" : event.city} · {formatDate(event.dates.start)} – {formatDate(event.dates.end)}
              <Link to={`/events/${event.id}`} className="inline-flex items-center gap-1 underline-offset-4 hover:underline">
                Event page <ExternalLink className="size-3" />
              </Link>
            </span>
          }
        />
        <Milestones steps={steps} />
        <div className="border-border bg-muted/40 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4" data-testid="next-action">
          <span className="flex flex-col">
            <span className="text-muted-foreground text-xs font-medium tracking-wide uppercase">Next</span>
            <span className="font-medium">{next.label}</span>
          </span>
          {next.action === "start-project" ? (
            <Button onClick={startProject}>Start</Button>
          ) : (
            next.to && (
              <Button asChild>
                <Link to={next.to}>Go</Link>
              </Button>
            )
          )}
        </div>
      </div>

      <section id="team" className="flex scroll-mt-24 flex-col gap-6">
        <h2 className="text-xl font-semibold tracking-tight">Team</h2>
        {teamsCanForm(event) && <SafetyTips userId={userId} />}
        {team ? <TeamSection event={event} team={team} viewerId={userId} /> : <NoTeam data={data} ctx={ctx} userId={userId} />}
      </section>

      {team && (
        <section id="project" className="flex scroll-mt-24 flex-col gap-6">
          <h2 className="text-xl font-semibold tracking-tight">Project</h2>
          <ProjectSection ctx={ctx} userId={userId} onStart={startProject} />
        </section>
      )}

      <section id="updates" className="flex scroll-mt-24 flex-col gap-6">
        <h2 className="text-xl font-semibold tracking-tight">Updates</h2>
        <Updates data={data} ctx={ctx} userId={userId} />
      </section>

      <section id="results" className="flex scroll-mt-24 flex-col gap-6">
        <h2 className="text-xl font-semibold tracking-tight">Results</h2>
        <Results ctx={ctx} />
      </section>

      {(ctx.resultsPublished || event.status === "past") && (
        <Section title="That's a wrap" description="Your work stays on your profile — and there's always another weekend.">
          {ctx.submission?.status === "published" && (
            <div>
              <Button variant="outline" onClick={() => void copyText(`${window.location.origin}/projects/${ctx.submission!.id}`, "Project link copied.")}>
                <Link2 /> Share your project
              </Button>
            </div>
          )}
          {suggested.length > 0 && (
            <ul className={listClass}>
              {suggested.map(({ event: e }) => (
                <li key={e.id}>
                  <ListRow to={`/events/${e.id}`}>
                    <span className="font-medium">{e.title}</span>
                    <span className="text-muted-foreground">
                      {e.mode === "online" ? "Online" : e.city} · {formatDate(e.dates.start)}
                    </span>
                  </ListRow>
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}

      {ctx.registered && registrationCancellable(event) && <CancelRegistration ctx={ctx} userId={userId} />}
    </div>
  )
}

const MILESTONE_HINT: Record<Milestone["state"], string> = {
  done: "Done",
  current: "Now",
  upcoming: "Later",
  optional: "Not used",
  "n/a": "Skipped",
}

function Milestones({ steps }: { steps: Milestone[] }) {
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Your progress">
      {steps.map((m) => (
        <li key={m.key} className="flex flex-col gap-1.5" aria-current={m.state === "current" ? "step" : undefined}>
          <span
            className={cn(
              "h-1.5 rounded-full",
              m.state === "done" ? "bg-foreground" : m.state === "current" ? "bg-primary" : "bg-muted",
              (m.state === "optional" || m.state === "n/a") && "bg-muted/50"
            )}
          />
          <span className={cn("flex items-center gap-1 text-xs", m.state === "current" ? "font-medium" : "text-muted-foreground")}>
            {m.state === "done" && <Check className="size-3" />}
            {m.label}
          </span>
          <span className="text-muted-foreground text-[11px]">{MILESTONE_HINT[m.state]}</span>
        </li>
      ))}
    </ol>
  )
}

function NoTeam({ data, ctx, userId }: { data: DbData; ctx: JourneyContext; userId: string }) {
  const invites = openInvitesFor(data, userId, ctx.event.id)
  if (invites.length)
    return (
      <div className="flex flex-col gap-3">
        {invites.map((i) => (
          <RequestCard key={i.id} kind="team-invite" id={i.id} viewerId={userId} />
        ))}
      </div>
    )
  return (
    <EmptyState
      icon={Users}
      title={teamsCanForm(ctx.event) ? "You're not on a team yet" : "You didn't join a team for this event"}
      description={teamsCanForm(ctx.event) ? "Matching suggests teammates whose skills fill your gaps." : "Teams are locked once the event starts."}
      action={
        teamsCanForm(ctx.event) && (
          <Button asChild>
            <Link to={`/participant/team-matching?eventId=${ctx.event.id}`}>Find teammates</Link>
          </Button>
        )
      }
    />
  )
}

function countdown(ms: number): string {
  if (ms <= 0) return "Submissions are closed"
  const h = Math.floor(ms / 3_600_000)
  if (h >= 48) return `${Math.floor(h / 24)} days left to submit`
  if (h >= 1) return `${h}h ${Math.floor((ms % 3_600_000) / 60_000)}m left to submit`
  return `${Math.max(1, Math.floor(ms / 60_000))} minutes left to submit`
}

function ProjectSection({ ctx, userId, onStart }: { ctx: JourneyContext; userId: string; onStart: () => void }) {
  const now = useNow(30_000)
  const { event, team, submission } = ctx
  const canStart = event.status === "live" || event.status === "registration-closed" || team?.status === "complete"
  if (!team) return null
  if (!submission)
    return (
      <EmptyState
        title="No project page yet"
        description={canStart ? "Start it now and fill it in as you build — only your team sees it until you submit." : "You can start your project page once your team is complete."}
        action={canStart && <Button onClick={onStart}>Start your project page</Button>}
      />
    )
  const left = new Date(event.dates.end).getTime() - now
  const checklist = submissionChecklist(submission, team)
  const open = left > 0
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="flex items-center gap-2">
          <Link to={`/projects/${submission.id}`} className="font-medium hover:underline">
            {submission.title}
          </Link>
          <StatusBadge status={submission.status} />
        </span>
        <span className="text-muted-foreground text-sm">
          {submission.submittedAt ? `Submitted ${formatDateTime(submission.submittedAt)}` : countdown(left)}
        </span>
      </div>
      {submission.status === "draft" && (
        <ul className="border-border divide-border divide-y rounded-lg border" aria-label="Submission checklist">
          {checklist.map((c) => (
            <li key={c.label} className={cn("flex items-center gap-2 p-3 text-sm", c.done && "text-muted-foreground")}>
              {c.done ? <Check className="size-4" /> : <span className="border-border size-4 rounded-full border" />}
              {c.label}
              {!c.required && <span className="text-xs">(recommended)</span>}
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        {open && submission.status !== "published" && (
          <Button variant="outline" asChild>
            <Link to={`/projects/${submission.id}?edit=1`}>Edit project</Link>
          </Button>
        )}
        {submission.status === "draft" && open && (
          <Button
            disabled={!canSubmit(submission, team)}
            onClick={() => {
              const result = submitProject(submission.id, userId)
              if (result.ok) toast.success("Submitted — the organizer and judges can see it now.")
              else toast.error(result.reason)
            }}
          >
            Submit project
          </Button>
        )}
        {submission.status === "submitted" && !open && (
          <Button
            onClick={() => {
              publishProject(submission.id)
              toast.success("Published — it's on your profile now.")
            }}
          >
            Publish to your profile
          </Button>
        )}
      </div>
      {submission.status === "submitted" && (
        <p className="text-muted-foreground text-sm">
          The organizer and judges can see it. It becomes public on your profiles when results are published{open ? "" : ", or when you publish it"}.
        </p>
      )}
    </div>
  )
}

function Updates({ data, ctx, userId }: { data: DbData; ctx: JourneyContext; userId: string }) {
  const [all, setAll] = useState(false)
  // Your team's items first, then everyone's; other teams' cards are theirs only.
  const items = data.broadcastItems
    .filter((b) => b.eventId === ctx.event.id && (!b.teamId || b.teamId === ctx.team?.id))
    .sort((a, b) => Number(Boolean(b.teamId)) - Number(Boolean(a.teamId)) || b.createdAt.localeCompare(a.createdAt))
  if (items.length === 0) return <p className="text-muted-foreground text-sm">The organizer hasn't posted anything yet.</p>
  const shown = all ? items : items.slice(0, 4)
  return (
    <div className="flex flex-col gap-3">
      {shown.map((item) => (
        <BroadcastFeedItem key={item.id} item={item} viewerUserId={userId} />
      ))}
      {items.length > shown.length && (
        <Button variant="ghost" className="self-start" onClick={() => setAll(true)}>
          Show {items.length - shown.length} older update{items.length - shown.length === 1 ? "" : "s"}
        </Button>
      )}
    </div>
  )
}

function Results({ ctx }: { ctx: JourneyContext }) {
  const { event, team } = ctx
  if (!event.judgingEnabled) return <p className="text-muted-foreground text-sm">This event isn't running judging, so there's no leaderboard.</p>
  if (!ctx.resultsPublished)
    return (
      <p className="text-muted-foreground text-sm">
        {event.status === "judging" ? "Judging is under way — results appear here once the organizer publishes them." : `Results come after the event ends on ${formatDate(event.dates.end)}.`}
      </p>
    )
  const entry = team ? event.leaderboard.find((l) => l.teamId === team.id) : undefined
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="flex items-center gap-2 text-sm">
        <Trophy className="size-4" />
        {entry ? (
          <span>
            {team!.name} placed <span className="font-semibold">#{entry.rank}</span> of {event.leaderboard.length}
          </span>
        ) : (
          "Results are published."
        )}
      </span>
      <Link to={`/events/${event.id}#leaderboard`} className="text-sm font-medium underline-offset-4 hover:underline">
        Full leaderboard →
      </Link>
    </div>
  )
}

function CancelRegistration({ ctx, userId }: { ctx: JourneyContext; userId: string }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  return (
    <Section title="Registration">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          {ctx.team ? "To cancel your registration, leave your team first." : `You can cancel until registration closes on ${formatDate(ctx.event.dates.regDeadline)}.`}
        </p>
        <Button variant="outline" size="sm" disabled={!!ctx.team} onClick={() => setOpen(true)}>
          Cancel registration
        </Button>
      </div>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Cancel your registration for ${ctx.event.title}?`}
        description="Your seat goes back to the pool and any pending team invites here are withdrawn. You can register again while registration is open."
        confirmLabel="Cancel registration"
        destructive
        onConfirm={() => {
          const result = cancelRegistration(ctx.event.id, userId)
          if (!result.ok) return toast.error(result.reason)
          toast.success("Registration cancelled.")
          navigate("/participant/events")
        }}
      />
    </Section>
  )
}
