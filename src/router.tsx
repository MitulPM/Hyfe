import { lazy, Suspense, type ComponentType } from "react"
import { createBrowserRouter, Navigate, useParams } from "react-router"
import { PageSkeleton } from "@/components/app/PageSkeleton"
import { RequireRole } from "@/components/app/RequireRole"
import { BareLayout } from "@/layouts/BareLayout"
import { DashboardLayout } from "@/layouts/DashboardLayout"
import { OrganizerEventLayout } from "@/layouts/OrganizerEventLayout"


// Every page outside the first screen loads on demand, so each role only downloads
// its own pages (critique 00 §I: one 1.3 MB bundle before). A per-page chunk shows
// the page skeleton while it arrives.
function page(load: () => Promise<Record<string, unknown>>, name: string) {
  const Component = lazy(() => load().then((m) => ({ default: m[name] as ComponentType })))
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Component />
    </Suspense>
  )
}

const CompanyProfile = page(() => import("@/pages/CompanyProfile"), "CompanyProfile")
const Inbox = page(() => import("@/pages/Inbox"), "Inbox")
const Notifications = page(() => import("@/pages/Notifications"), "Notifications")
const Onboarding = page(() => import("@/pages/Onboarding"), "Onboarding")
const OrganizerAutoGrouping = page(() => import("@/pages/OrganizerAutoGrouping"), "OrganizerAutoGrouping")
const OrganizerBroadcastComposer = page(() => import("@/pages/OrganizerBroadcastComposer"), "OrganizerBroadcastComposer")
const OrganizerCreateEvent = page(() => import("@/pages/OrganizerCreateEvent"), "OrganizerCreateEvent")
const OrganizerEditEvent = page(() => import("@/pages/OrganizerEditEvent"), "OrganizerEditEvent")
const OrganizerEventDashboard = page(() => import("@/pages/OrganizerEventDashboard"), "OrganizerEventDashboard")
const OrganizerEvents = page(() => import("@/pages/OrganizerEvents"), "OrganizerEvents")
const OrganizerJudging = page(() => import("@/pages/OrganizerJudging"), "OrganizerJudging")
const OrganizerPlaybook = page(() => import("@/pages/OrganizerPlaybook"), "OrganizerPlaybook")
const OrganizerPostEventReport = page(() => import("@/pages/OrganizerPostEventReport"), "OrganizerPostEventReport")
const OrganizerRoster = page(() => import("@/pages/OrganizerRoster"), "OrganizerRoster")
const InvestorEventDiscovery = page(() => import("@/pages/InvestorEventDiscovery"), "InvestorEventDiscovery")
const InvestorInvestmentTrackingDashboard = page(() => import("@/pages/InvestorInvestmentTrackingDashboard"), "InvestorInvestmentTrackingDashboard")
const InvestorPortfolioView = page(() => import("@/pages/InvestorPortfolioView"), "InvestorPortfolioView")
const InvestorRoiReport = page(() => import("@/pages/InvestorRoiReport"), "InvestorRoiReport")
const InvestorSignupLanding = page(() => import("@/pages/InvestorSignupLanding"), "InvestorSignupLanding")
const InvestorSponsorshipTierDetail = page(() => import("@/pages/InvestorSponsorshipTierDetail"), "InvestorSponsorshipTierDetail")
const ParticipantBroadcastFeed = page(() => import("@/pages/ParticipantBroadcastFeed"), "ParticipantBroadcastFeed")
const ParticipantEventFeed = page(() => import("@/pages/ParticipantEventFeed"), "ParticipantEventFeed")
const ParticipantHistory = page(() => import("@/pages/ParticipantHistory"), "ParticipantHistory")
const ParticipantSubmission = page(() => import("@/pages/ParticipantSubmission"), "ParticipantSubmission")
const ParticipantTrustScore = page(() => import("@/pages/ParticipantTrustScore"), "ParticipantTrustScore")
const OrganizerSponsorMatching = page(() => import("@/pages/OrganizerSponsorMatching"), "OrganizerSponsorMatching")
const OrganizerTemplateLibrary = page(() => import("@/pages/OrganizerTemplateLibrary"), "OrganizerTemplateLibrary")
const ParticipantMyTeam = page(() => import("@/pages/ParticipantMyTeam"), "ParticipantMyTeam")
const ParticipantTeamMatching = page(() => import("@/pages/ParticipantTeamMatching"), "ParticipantTeamMatching")
const Profile = page(() => import("@/pages/Profile"), "Profile")
const PublicEventReport = page(() => import("@/pages/PublicEventReport"), "PublicEventReport")
const RecruiterCandidateDetail = page(() => import("@/pages/RecruiterCandidateDetail"), "RecruiterCandidateDetail")
const RecruiterInterviewRequests = page(() => import("@/pages/RecruiterInterviewRequests"), "RecruiterInterviewRequests")
const RecruiterJudgeInvitation = page(() => import("@/pages/RecruiterJudgeInvitation"), "RecruiterJudgeInvitation")
const RecruiterMassMessageComposer = page(() => import("@/pages/RecruiterMassMessageComposer"), "RecruiterMassMessageComposer")
const RecruiterShortlist = page(() => import("@/pages/RecruiterShortlist"), "RecruiterShortlist")
const RecruiterTalentDirectory = page(() => import("@/pages/RecruiterTalentDirectory"), "RecruiterTalentDirectory")
const Search = page(() => import("@/pages/Search"), "Search")
const Settings = page(() => import("@/pages/Settings"), "Settings")
const Today = page(() => import("@/pages/Today"), "Today")
const Landing = page(() => import("@/pages/Landing"), "Landing")
const RoleEntry = page(() => import("@/pages/RoleEntry"), "RoleEntry")
const EventDetail = page(() => import("@/pages/EventDetail"), "EventDetail")
const About = page(() => import("@/pages/About"), "About")

// Submissions moved to the role-neutral /projects/:id; old links still work.
function LegacySubmissionRedirect() {
  const { id } = useParams()
  return <Navigate to={`/projects/${id}`} replace />
}

// Full route tree per docs/Pages.md. Role areas are gated (RequireRole); organizer
// event tools share OrganizerEventLayout. See openspec/specs/common/app-navigation.

export const router = createBrowserRouter([
  {
    element: <BareLayout />,
    children: [
      { path: "/", element: Landing },
      { path: "/start", element: RoleEntry },
      { path: "/onboarding", element: Onboarding },
      {
        path: "/about",
        element: About,
      },
      { path: "/invest/:eventId", element: InvestorSignupLanding },
      // The link organizers send sponsors — readable without signing in.
      { path: "/events/:id/report", element: PublicEventReport },
    ],
  },
  {
    element: <DashboardLayout />,
    children: [
      // Common
      { path: "/today", element: Today },
      { path: "/dashboard", element: <Navigate to="/today" replace /> },
      { path: "/events/:id", element: EventDetail },
      { path: "/projects/:id", element: ParticipantSubmission },
      { path: "/profile/me", element: Profile },
      { path: "/profile/:id", element: Profile },
      { path: "/search", element: Search },
      { path: "/notifications", element: Notifications },
      { path: "/inbox/:threadId?", element: Inbox },
      { path: "/settings", element: Settings },
      { path: "/company/:id", element: CompanyProfile },
      { path: "/participant/submissions/:id", element: <LegacySubmissionRedirect /> },

      {
        element: <RequireRole role="participant" />,
        children: [
          { path: "/participant/feed", element: ParticipantEventFeed },
          { path: "/participant/team-matching", element: ParticipantTeamMatching },
          { path: "/participant/my-team", element: ParticipantMyTeam },
          { path: "/participant/events/:id/feed", element: ParticipantBroadcastFeed },
          { path: "/participant/trust-score", element: ParticipantTrustScore },
          { path: "/participant/history", element: ParticipantHistory },
        ],
      },

      {
        element: <RequireRole role="organizer" />,
        children: [
          { path: "/organizer/events", element: OrganizerEvents },
          { path: "/organizer/events/new", element: OrganizerCreateEvent },
          { path: "/organizer/templates", element: OrganizerTemplateLibrary },
          { path: "/organizer/playbook", element: OrganizerPlaybook },
          {
            path: "/organizer/events/:id",
            element: <OrganizerEventLayout />,
            children: [
              { index: true, element: OrganizerEventDashboard },
              { path: "edit", element: OrganizerEditEvent },
              { path: "feed/compose", element: OrganizerBroadcastComposer },
              { path: "auto-group", element: OrganizerAutoGrouping },
              { path: "roster", element: OrganizerRoster },
              { path: "judging", element: OrganizerJudging },
              { path: "sponsors", element: OrganizerSponsorMatching },
              { path: "report", element: OrganizerPostEventReport },
            ],
          },
        ],
      },

      {
        element: <RequireRole role="recruiter" />,
        children: [
          { path: "/recruiter/talent", element: RecruiterTalentDirectory },
          { path: "/recruiter/talent/message", element: RecruiterMassMessageComposer },
          { path: "/recruiter/talent/:id", element: RecruiterCandidateDetail },
          { path: "/recruiter/interviews", element: RecruiterInterviewRequests },
          { path: "/recruiter/shortlist", element: RecruiterShortlist },
          { path: "/recruiter/judging/:eventId", element: RecruiterJudgeInvitation },
        ],
      },

      {
        element: <RequireRole role="investor" />,
        children: [
          { path: "/investor/discover", element: InvestorEventDiscovery },
          { path: "/investor/events/:id/sponsor", element: InvestorSponsorshipTierDetail },
          { path: "/investor/investments/:id", element: InvestorInvestmentTrackingDashboard },
          { path: "/investor/investments/:id/report", element: InvestorRoiReport },
          { path: "/investor/portfolio", element: InvestorPortfolioView },
        ],
      },
    ],
  },
])
