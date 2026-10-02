import { useState } from "react"
import { useAutoAnimate } from "@formkit/auto-animate/react"
import { Mail, Star } from "lucide-react"
import { Link } from "react-router"
import { toast } from "sonner"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { CandidateActions } from "@/components/recruiter/CandidateActions"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { toggleShortlist } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import { getUser, type ParticipantProfile } from "@/lib/mock-data"
import { scoreColor } from "@/lib/score-color"
import { bestHackathon, roleSummary } from "@/lib/talent-signals"
import { useViewer } from "@/lib/viewer"

const PLACED = new Set(["Winner", "Runner-up", "Finalist"])

// See openspec/specs/recruiter/shortlist. Saved candidates, compared on what
// differentiates them, with a bulk next step (message the selection).
export function RecruiterShortlist() {
  const { userId: recruiterId } = useViewer()
  const { shortlists, participantProfiles } = useData()
  const shortlist = shortlists[recruiterId] ?? []
  const [selected, setSelected] = useState<string[]>([])
  const [listRef] = useAutoAnimate()

  const candidates = shortlist
    .map((id) => participantProfiles.find((p) => p.userId === id))
    .filter((p): p is ParticipantProfile => Boolean(p))
  // Selection can't outlive the shortlist entry it refers to.
  const activeSelection = selected.filter((id) => shortlist.includes(id))
  const compared = candidates.filter((c) => activeSelection.includes(c.userId))

  function toggleSelected(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]))
  }

  function remove(candidate: ParticipantProfile) {
    toggleShortlist(recruiterId, candidate.userId)
    toast.success(`${getUser(candidate.userId)?.name} removed from shortlist`, {
      action: { label: "Undo", onClick: () => toggleShortlist(recruiterId, candidate.userId) },
    })
  }

  if (candidates.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Shortlist" />
        <EmptyState
          icon={Star}
          title="Your shortlist is empty"
          description="Star people in the talent directory to compare them here."
          action={
            <Button size="sm" asChild>
              <Link to="/recruiter/talent">Browse talent</Link>
            </Button>
          }
        />
      </div>
    )
  }

  const rows: { label: string; value: (c: ParticipantProfile) => React.ReactNode }[] = [
    { label: "Trust", value: (c) => <span style={{ color: scoreColor(c.trustScore.overallScore) }}>{c.trustScore.overallScore}</span> },
    { label: "Best result", value: (c) => bestHackathon(c)?.outcome ?? "—" },
    { label: "Hackathons / wins", value: (c) => `${c.pastHackathons.length} / ${c.pastHackathons.filter((h) => h.outcome === "Winner").length}` },
    { label: "Placed", value: (c) => c.pastHackathons.filter((h) => PLACED.has(h.outcome)).length },
    { label: "Usual role", value: (c) => roleSummary(c)[0]?.role ?? "—" },
    { label: "Skills", value: (c) => c.skills.join(", ") },
    { label: "Experience", value: (c) => c.experienceLevel },
    { label: "City", value: (c) => { const u = getUser(c.userId); return u ? `${u.city} (tier ${u.cityTier})` : "—" } },
    { label: "Verified", value: (c) => [c.trustScore.connected.github && "GitHub", c.trustScore.connected.linkedin && "LinkedIn"].filter(Boolean).join(", ") || "None" },
  ]

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Shortlist"
        description={`${candidates.length} saved · select people to compare or message them together`}
        actions={
          activeSelection.length > 0 && (
            <Button size="sm" asChild>
              <Link to={`/recruiter/talent/message?${activeSelection.map((id) => `to=${id}`).join("&")}`}>
                <Mail /> Message {activeSelection.length} selected
              </Link>
            </Button>
          )
        }
      />

      {compared.length >= 2 && (
        <Section title="Side by side">
          <div className="border-border overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-border border-b">
                  <th className="p-3 text-left" />
                  {compared.map((c) => (
                    <th key={c.userId} className="p-3 text-left font-medium">
                      {getUser(c.userId)?.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label} className="border-border border-b last:border-0">
                    <th scope="row" className="text-muted-foreground p-3 text-left font-normal whitespace-nowrap">
                      {row.label}
                    </th>
                    {compared.map((c) => (
                      <td key={c.userId} className="p-3">
                        {row.value(c)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      <ul ref={listRef} className="border-border divide-border divide-y rounded-lg border">
        {candidates.map((candidate) => {
          const user = getUser(candidate.userId)
          const isSelected = activeSelection.includes(candidate.userId)
          return (
            <li key={candidate.userId} className={isSelected ? "bg-muted/60 flex flex-wrap items-center gap-3 p-3" : "flex flex-wrap items-center gap-3 p-3"}>
              <Checkbox
                checked={isSelected}
                onCheckedChange={() => toggleSelected(candidate.userId)}
                aria-label={`Select ${user?.name}`}
              />
              <Avatar>
                <AvatarImage src={user?.avatar} alt="" />
                <AvatarFallback>{user?.name?.slice(0, 2)}</AvatarFallback>
              </Avatar>
              <Link to={`/recruiter/talent/${candidate.userId}`} className="min-w-0 flex-1">
                <span className="block font-medium hover:underline">{user?.name}</span>
                <span className="text-muted-foreground block truncate text-sm">
                  {candidate.skills.join(", ")} · {bestHackathon(candidate)?.outcome ?? "No results yet"}
                </span>
              </Link>
              <CandidateActions candidateId={candidate.userId} />
              <Button variant="ghost" size="sm" onClick={() => remove(candidate)}>
                Remove
              </Button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
