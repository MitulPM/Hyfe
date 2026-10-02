import { Link, Navigate, useParams } from "react-router"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { StatusBadge } from "@/components/app/StatusBadge"
import { ParticipantPublicView } from "@/components/participant/ParticipantPublicView"
import { CandidateActions } from "@/components/recruiter/CandidateActions"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useData } from "@/lib/db/store"
import { formatDate } from "@/lib/format"
import { getUser } from "@/lib/mock-data"
import { useViewer } from "@/lib/viewer"

// One template, role-aware body — see docs/Page Specs - Common.md ("Profile page
// (own + public view)"). /profile/me resolves to the acting viewer. A participant's
// profile carries their whole record — history, projects, roles, verified trust —
// the same data a recruiter sees on Candidate Detail ("portable reputation").
export function Profile() {
  const params = useParams()
  const viewer = useViewer()
  const { participantProfiles, organizerProfiles, recruiterProfiles, investorProfiles, events } = useData()
  const userId = params.id ?? viewer.userId
  const isOwn = userId === viewer.userId
  const user = getUser(userId)

  const participant = participantProfiles.find((p) => p.userId === userId)
  const organizer = organizerProfiles.find((o) => o.userId === userId)
  const recruiter = recruiterProfiles.find((r) => r.userId === userId)
  const investor = investorProfiles.find((i) => i.userId === userId)

  // A participant's own profile lives on Me, with its visibility controls (p4b-01).
  if (!params.id && viewer.role === "participant") return <Navigate to="/me" replace />
  if (!user) return <EmptyState title="Profile not found" description="This person may have left Hyfe." />

  const organizedEvents = organizer ? events.filter((e) => e.organizerId === userId) : []

  return (
    <div className="flex max-w-3xl flex-col gap-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="size-16">
            <AvatarImage src={user.avatar} alt="" />
            <AvatarFallback>{user.name.slice(0, 2)}</AvatarFallback>
          </Avatar>
          <PageHeader
            title={user.name}
            description={
              <span className="flex flex-wrap items-center gap-2">
                {user.city && `${user.city} · tier ${user.cityTier}`}
                {isOwn && <Badge variant="secondary">You</Badge>}
              </span>
            }
          />
        </div>
        {isOwn && (
          <Button variant="outline" size="sm" asChild>
            <Link to="/settings">Edit profile</Link>
          </Button>
        )}
        {!isOwn && viewer.role === "recruiter" && participant && <CandidateActions candidateId={userId} />}
      </div>

      {participant && <ParticipantPublicView profile={participant} isOwn={isOwn} />}

      {organizer && (
        <Section title="Organizes">
          <p className="font-medium">{organizer.orgName}</p>
          {organizedEvents.length === 0 ? (
            <p className="text-muted-foreground text-sm">No events yet.</p>
          ) : (
            <ul className="border-border divide-border divide-y rounded-lg border">
              {organizedEvents.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                  <Link to={`/events/${e.id}`} className="font-medium hover:underline">
                    {e.title}
                  </Link>
                  <span className="flex items-center gap-2">
                    <span className="text-muted-foreground">{formatDate(e.dates.start)}</span>
                    <StatusBadge status={e.status} />
                  </span>
                </li>
              ))}
            </ul>
          )}
          {organizer.isFirstTimeOrganizer && <p className="text-muted-foreground text-sm">First-time organizer</p>}
        </Section>
      )}

      {recruiter && (
        <Section title="Recruits for">
          <Link to={`/company/${userId}`} className="font-medium hover:underline">
            {recruiter.companyName} →
          </Link>
          <div className="flex flex-wrap gap-2">
            {recruiter.industryTags.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
        </Section>
      )}

      {investor && (
        <Section title="Invests through">
          <Link to={`/company/${userId}`} className="font-medium hover:underline">
            {investor.firmName} →
          </Link>
          <div className="flex flex-wrap gap-2">
            {investor.focusAreas.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
        </Section>
      )}
    </div>
  )
}
