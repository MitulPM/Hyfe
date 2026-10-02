import { ExternalLink } from "lucide-react"
import { Link, useParams } from "react-router"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { HackathonHistoryList } from "@/components/participant/HackathonHistoryList"
import { TrustSummary } from "@/components/participant/TrustSummary"
import { CandidateActions } from "@/components/recruiter/CandidateActions"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useData } from "@/lib/db/store"
import { getEvent, getUser } from "@/lib/mock-data"
import { roleSummary } from "@/lib/talent-signals"

// See openspec/specs/recruiter/candidate-detail. The hiring case on one page: the
// verified trust breakdown, the projects they shipped (inline, not a click away),
// how they work on teams, and every result — with the same Shortlist and interview
// actions as the candidate's public profile.
export function RecruiterCandidateDetail() {
  const { id } = useParams()
  const { participantProfiles, teams, submissions } = useData()
  const candidate = participantProfiles.find((p) => p.userId === id)
  const user = id ? getUser(id) : undefined

  if (!candidate || !user) {
    return (
      <EmptyState
        title="Candidate not found"
        action={
          <Button variant="outline" size="sm" asChild>
            <Link to="/recruiter/talent">Back to talent</Link>
          </Button>
        }
      />
    )
  }

  const roles = roleSummary(candidate)
  const total = candidate.pastHackathons.length
  const myTeams = new Set(teams.filter((t) => t.members.some((m) => m.userId === candidate.userId)).map((t) => t.id))
  const projects = submissions.filter((s) => myTeams.has(s.teamId) && s.status === "published")

  return (
    <div className="flex max-w-3xl flex-col gap-10">
      <div className="flex flex-col gap-4">
        <Link to="/recruiter/talent" className="text-muted-foreground hover:text-foreground w-fit text-sm">
          ← Talent
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar className="size-16">
              <AvatarImage src={user.avatar} alt="" />
              <AvatarFallback>{user.name.slice(0, 2)}</AvatarFallback>
            </Avatar>
            <PageHeader
              title={user.name}
              description={`${user.city}${user.cityTier >= 3 ? ` (tier ${user.cityTier})` : ""} · ${candidate.experienceLevel}`}
            />
          </div>
          <CandidateActions candidateId={candidate.userId} />
        </div>
        <div className="flex flex-wrap gap-2">
          {candidate.skills.map((skill) => (
            <Badge key={skill} variant="secondary">{skill}</Badge>
          ))}
          {candidate.interests.map((i) => (
            <Badge key={i} variant="outline">
              {i}
            </Badge>
          ))}
        </div>
      </div>

      <Section title="Trust score">
        <TrustSummary trust={candidate.trustScore} onHyfe={candidate.pastHackathons.length} />
      </Section>

      <Section title={`Projects (${projects.length})`}>
        {projects.length === 0 ? (
          <p className="text-muted-foreground text-sm">No published projects yet.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {projects.map((p) => (
              <li key={p.id} className="border-border flex flex-col gap-2 rounded-lg border p-4">
                <Link to={`/projects/${p.id}`} className="font-semibold hover:underline">
                  {p.title}
                </Link>
                <span className="text-muted-foreground text-xs">{getEvent(p.eventId)?.title}</span>
                <p className="line-clamp-3 text-sm">{p.description}</p>
                <div className="flex flex-wrap gap-1.5">
                  {p.techTags.map((t) => (
                    <Badge key={t} variant="outline">
                      {t}
                    </Badge>
                  ))}
                </div>
                {p.demoLink && (
                  <a href={p.demoLink} target="_blank" rel="noreferrer" className="inline-flex w-fit items-center gap-1 text-sm font-medium hover:underline">
                    Live demo <ExternalLink className="size-3.5" />
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section
        title="Hackathons"
        description={roles.length > 0 ? `Took the ${roles.map((r) => `${r.role} role in ${r.count} of ${total}`).join(", ")}.` : undefined}
      >
        <HackathonHistoryList profile={candidate} />
      </Section>
    </div>
  )
}
