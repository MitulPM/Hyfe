import { History } from "lucide-react"
import { Link } from "react-router"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { StatBlock } from "@/components/app/StatBlock"
import { HackathonHistoryList } from "@/components/participant/HackathonHistoryList"
import { Button } from "@/components/ui/button"
import { useViewer } from "@/lib/viewer"

// See docs/Page Specs - Participant.md ("Hackathon history / timeline") and
// openspec/specs/participant/hackathon-history. Newest first by the event's real
// dates, each linking to the event and the team's project — the same list a
// recruiter sees on Candidate Detail.
export function ParticipantHistory() {
  const { participant: profile } = useViewer()
  const history = profile?.pastHackathons ?? []

  if (!profile || history.length === 0) {
    return (
      <div className="flex max-w-3xl flex-col gap-6">
        <PageHeader title="Hackathon history" />
        <EmptyState
          icon={History}
          title="No hackathons yet"
          description="Every event you build at shows up here — with your team, your role and your project."
          action={
            <Button asChild>
              <Link to="/participant/feed">Browse events</Link>
            </Button>
          }
        />
      </div>
    )
  }

  const placed = history.filter((h) => h.outcome === "Winner" || h.outcome === "Runner-up" || h.outcome === "Finalist").length
  const wins = history.filter((h) => h.outcome === "Winner").length

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <PageHeader title="Hackathon history" description="Your record on Hyfe — it travels with you to every team and recruiter." />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatBlock label="Hackathons" value={history.length} />
        <StatBlock label="Placed (finalist or better)" value={placed} />
        <StatBlock label="Wins" value={wins} />
      </div>
      <HackathonHistoryList profile={profile} />
    </div>
  )
}
