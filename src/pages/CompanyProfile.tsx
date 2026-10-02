import { Link, useParams } from "react-router"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { StatBlock } from "@/components/app/StatBlock"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { useData } from "@/lib/db/store"
import { formatDate } from "@/lib/format"
import { getEvent, getUser } from "@/lib/mock-data"

// See docs/Page Specs - Common.md ("Company / firm profile") and
// openspec/specs/common/company-firm-profile. Exactly one body renders — a
// company or an investment firm — with what a counterpart needs to act on: for a
// company, the roles it's hiring for and the events its people judged; for a firm,
// the events it has backed (a credibility signal for organizers).
export function CompanyProfile() {
  const { id } = useParams()
  const { recruiterProfiles, investorProfiles, judgeInvitations, interviewRequests, investments } = useData()
  const recruiter = recruiterProfiles.find((r) => r.userId === id)
  const investor = investorProfiles.find((i) => i.userId === id)
  const contact = id ? getUser(id) : undefined

  if (!recruiter && !investor) {
    return <EmptyState title="Company or firm not found" description="The link may be out of date." />
  }

  const name = recruiter?.companyName ?? investor!.firmName
  const logo = recruiter?.companyLogo ?? investor!.firmLogo

  const header = (
    <div className="flex items-center gap-4">
      <Avatar className="size-16 rounded-lg">
        <AvatarImage src={logo} alt="" />
        <AvatarFallback className="rounded-lg">{name.slice(0, 2)}</AvatarFallback>
      </Avatar>
      <PageHeader
        title={name}
        description={`${recruiter ? "Company" : "Investment firm"}${contact ? ` · contact: ${contact.name}${contact.city ? `, ${contact.city}` : ""}` : ""}`}
      />
    </div>
  )

  if (recruiter) {
    const judged = judgeInvitations.filter((j) => j.recruiterId === recruiter.userId && j.status !== "declined")
    const interviews = interviewRequests.filter((r) => r.recruiterId === recruiter.userId)
    return (
      <div className="flex max-w-3xl flex-col gap-10">
        {header}
        <div className="grid gap-3 sm:grid-cols-3">
          <StatBlock label="Open roles" value={recruiter.openRoles.length} />
          <StatBlock label="Events judged" value={judged.length} />
          <StatBlock label="Interviews offered" value={interviews.length} />
        </div>
        <Section title="Hiring for">
          {recruiter.openRoles.length === 0 ? (
            <p className="text-muted-foreground text-sm">No open roles listed right now.</p>
          ) : (
            <ul className="flex flex-col gap-1 text-sm">
              {recruiter.openRoles.map((role) => (
                <li key={role}>{role}</li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="Industries">
          <div className="flex flex-wrap gap-2">
            {recruiter.industryTags.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
        </Section>
        {judged.length > 0 && (
          <Section title="Hackathon involvement">
            <ul className="flex flex-col gap-1 text-sm">
              {judged.map((j) => (
                <li key={j.eventId}>
                  Judge at{" "}
                  <Link to={`/events/${j.eventId}`} className="font-medium hover:underline">
                    {getEvent(j.eventId)?.title}
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    )
  }

  const backed = investments.filter((i) => i.investorId === investor!.userId && i.status === "confirmed")
  const underserved = backed.filter((i) => getEvent(i.eventId)?.isUnderservedRegion).length
  return (
    <div className="flex max-w-3xl flex-col gap-10">
      {header}
      <div className="grid gap-3 sm:grid-cols-3">
        <StatBlock label="Events backed" value={backed.length} />
        <StatBlock label="In tier-3/4/5 cities" value={underserved} />
        <StatBlock label="Focus areas" value={investor!.focusAreas.length} />
      </div>
      <Section title="Focus areas">
        <div className="flex flex-wrap gap-2">
          {investor!.focusAreas.map((tag) => (
            <Badge key={tag} variant="outline">
              {tag}
            </Badge>
          ))}
        </div>
      </Section>
      <Section title="Events backed">
        {backed.length === 0 ? (
          <p className="text-muted-foreground text-sm">No confirmed sponsorships yet.</p>
        ) : (
          <ul className="border-border divide-border divide-y rounded-lg border">
            {backed.map((i) => {
              const event = getEvent(i.eventId)
              return (
                <li key={i.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                  <Link to={`/events/${i.eventId}`} className="font-medium hover:underline">
                    {event?.title}
                  </Link>
                  <span className="text-muted-foreground flex items-center gap-2">
                    {i.tier} · {event && formatDate(event.dates.start)}
                    {event && <StatusBadge status={event.status} />}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </Section>
    </div>
  )
}
