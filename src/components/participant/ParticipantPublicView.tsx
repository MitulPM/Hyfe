import { ExternalLink } from "lucide-react"
import { Link } from "react-router"
import { Section } from "@/components/app/Section"
import { HackathonHistoryList } from "@/components/participant/HackathonHistoryList"
import { TrustSummary } from "@/components/participant/TrustSummary"
import { Badge } from "@/components/ui/badge"
import type { ParticipantProfile } from "@/lib/mock-data"

const EXPERIENCE_LABEL = { newcomer: "New to hackathons", intermediate: "Some hackathon experience", experienced: "Experienced" }

// What anyone (a recruiter, a teammate) sees of a participant: skills, verified
// trust and their hackathon record. Shared by Profile and the Me page's preview.
export function ParticipantPublicView({ profile: participant, isOwn = false }: { profile: ParticipantProfile; isOwn?: boolean }) {
  return (
    <>
          <Section title="Skills & interests">
            <div className="flex flex-wrap gap-2">
              {participant.skills.map((skill) => (
                <Badge key={skill} variant="secondary">{skill}</Badge>
              ))}
              {participant.interests.map((i) => (
                <Badge key={i} variant="outline">
                  {i}
                </Badge>
              ))}
            </div>
            <p className="text-muted-foreground text-sm">{EXPERIENCE_LABEL[participant.experienceLevel]}</p>
            {(participant.portfolioLinks.github || participant.portfolioLinks.linkedin) && (
              <div className="flex gap-4 text-sm">
                {participant.portfolioLinks.github && (
                  <a href={participant.portfolioLinks.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                    GitHub <ExternalLink className="size-3" />
                  </a>
                )}
                {participant.portfolioLinks.linkedin && (
                  <a href={participant.portfolioLinks.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                    LinkedIn <ExternalLink className="size-3" />
                  </a>
                )}
              </div>
            )}
          </Section>
          <Section
            title="Trust score"
            actions={
              isOwn && (
                <Link to="/me#verification" className="text-sm underline-offset-4 hover:underline">
                  Improve it →
                </Link>
              )
            }
          >
            <TrustSummary trust={participant.trustScore} onHyfe={participant.pastHackathons.length} />
          </Section>
          <Section title="Hackathons">
            <HackathonHistoryList profile={participant} />
          </Section>
    </>
  )
}
