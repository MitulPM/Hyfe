import { lazy, Suspense, type ComponentType } from "react"
import { createBrowserRouter, Navigate, useLocation, useParams } from "react-router"
import { useData } from "@/lib/db/store"
import { LEGACY_TOOL_PATHS } from "@/lib/workspace"
import { useViewer } from "@/lib/viewer"
import { PageSkeleton } from "@/components/app/PageSkeleton"
import { RequireRole } from "@/components/app/RequireRole"
import { RouteError } from "@/components/app/RouteError"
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
const OrganizerWrapUp = page(() => import("@/pages/OrganizerWrapUp"), "OrganizerWrapUp")
const OrganizerRoster = page(() => import("@/pages/OrganizerRoster"), "OrganizerRoster")
const InvestorEventDiscovery = page(() => import("@/pages/InvestorEventDiscovery"), "InvestorEventDiscovery")
const InvestorSponsorshipRoom = page(() => import("@/pages/InvestorSponsorshipRoom"), "InvestorSponsorshipRoom")
const InvestorSponsorships = page(() => import("@/pages/InvestorSponsorships"), "InvestorSponsorships")
const InvestorSignupLanding = page(() => import("@/pages/InvestorSignupLanding"), "InvestorSignupLanding")
const ParticipantEventJourney = page(() => import("@/pages/ParticipantEventJourney"), "ParticipantEventJourney")
const ParticipantMyEvents = page(() => import("@/pages/ParticipantMyEvents"), "ParticipantMyEvents")
const LegacyMyTeamRedirect = page(() => import("@/pages/ParticipantMyEvents"), "LegacyMyTeamRedirect")
const ParticipantEventFeed = page(() => import("@/pages/ParticipantEventFeed"), "ParticipantEventFeed")
const ParticipantMe = page(() => import("@/pages/ParticipantMe"), "ParticipantMe")
const ParticipantSubmission = page(() => import("@/pages/ParticipantSubmission"), "ParticipantSubmission")
const OrganizerSponsorMatching = page(() => import("@/pages/OrganizerSponsorMatching"), "OrganizerSponsorMatching")
const OrganizerTemplateLibrary = page(() => import("@/pages/OrganizerTemplateLibrary"), "OrganizerTemplateLibrary")
const ParticipantTeamMatching = page(() => import("@/pages/ParticipantTeamMatching"), "ParticipantTeamMatching")
const Profile = page(() => import("@/pages/Profile"), "Profile")
const PublicEventReport = page(() => import("@/pages/PublicEventReport"), "PublicEventReport")
const RecruiterCandidateDetail = page(() => import("@/pages/RecruiterCandidateDetail"), "RecruiterCandidateDetail")
const RecruiterPipeline = page(() => import("@/pages/RecruiterPipeline"), "RecruiterPipeline")
const RecruiterJudgeInvitation = page(() => import("@/pages/RecruiterJudgeInvitation"), "RecruiterJudgeInvitation")
const RecruiterMassMessageComposer = page(() => import("@/pages/RecruiterMassMessageComposer"), "RecruiterMassMessageComposer")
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

// The event feed is now the journey page's Updates section (p4-16).
function LegacyFeedRedirect() {
  const { id } = useParams()
  return <Navigate to={`/participant/events/${id}#updates`} replace />
}

// Packages, tracking and the ROI report are sections of the sponsorship room (p6-12).
function LegacyRoomRedirect({ section }: { section?: "spend" | "report" }) {
  const { id } = useParams()
  const investment = useData().investments.find((i) => i.id === id)
  const eventId = section ? investment?.eventId : id
  return <Navigate to={eventId ? `/investor/sponsorships/${eventId}${section ? `#${section}` : ""}` : "/investor/sponsorships"} replace />
}

// Former organizer tabs now live under the workspace groups (p3-12).
function LegacyToolRedirect({ to }: { to: string }) {
  const { id } = useParams()
  const { search } = useLocation()
  return <Navigate to={`/organizer/events/${id}/${to}${search}`} replace />
}

// Templates moved into each event's Communication tools (p3-06); with no event
// yet, the library still opens on its own.
function TemplatesRedirect() {
  const { userId } = useViewer()
  const latest = useData()
    .events.filter((e) => e.organizerId === userId)
    .sort((a, b) => b.dates.start.localeCompare(a.dates.start))[0]
  return latest ? <Navigate to={`/organizer/events/${latest.id}/communication/templates`} replace /> : OrganizerTemplateLibrary
}

// Full route tree per docs/Pages.md. Role areas are gated (RequireRole); organizer
// event tools share OrganizerEventLayout. See openspec/specs/common/app-navigation.

export const router = createBrowserRouter([
  {
    element: <BareLayout />,
    errorElement: <RouteError />,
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
    errorElement: <RouteError />,
    children: [
      {
        // Render errors inside the shell stay inside the shell (p7-01).
        errorElement: <RouteError />,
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
              { path: "/participant/events", element: ParticipantMyEvents },
              { path: "/participant/events/:id", element: ParticipantEventJourney },
              { path: "/participant/events/:id/feed", element: <LegacyFeedRedirect /> },
              { path: "/participant/my-team", element: LegacyMyTeamRedirect },
              { path: "/me", element: ParticipantMe },
              { path: "/participant/trust-score", element: <Navigate to="/me#verification" replace /> },
              { path: "/participant/history", element: <Navigate to="/me#track-record" replace /> },
            ],
          },

          {
            element: <RequireRole role="organizer" />,
            children: [
              { path: "/organizer/events", element: OrganizerEvents },
              { path: "/organizer/events/new", element: OrganizerCreateEvent },
              { path: "/organizer/templates", element: <TemplatesRedirect /> },
              { path: "/organizer/playbook", element: OrganizerPlaybook },
              {
                path: "/organizer/events/:id",
                element: <OrganizerEventLayout />,
                children: [
                  {
                    errorElement: <RouteError />,
                    children: [
                      { index: true, element: OrganizerEventDashboard },
                      { path: "setup", element: OrganizerEditEvent },
                      { path: "people", element: OrganizerRoster },
                      { path: "people/teams", element: OrganizerAutoGrouping },
                      { path: "communication", element: OrganizerBroadcastComposer },
                      { path: "communication/templates", element: OrganizerTemplateLibrary },
                      { path: "sponsorships", element: OrganizerSponsorMatching },
                      { path: "judging", element: OrganizerJudging },
                      { path: "wrap-up", element: OrganizerWrapUp },
                      ...Object.entries(LEGACY_TOOL_PATHS).map(([from, to]) => ({ path: from, element: <LegacyToolRedirect to={to} /> })),
                    ],
                  },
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
              { path: "/recruiter/pipeline", element: RecruiterPipeline },
              { path: "/recruiter/interviews", element: <Navigate to="/recruiter/pipeline" replace /> },
              { path: "/recruiter/shortlist", element: <Navigate to="/recruiter/pipeline?view=list" replace /> },
              { path: "/recruiter/judging/:eventId", element: RecruiterJudgeInvitation },
            ],
          },

          {
            element: <RequireRole role="investor" />,
            children: [
              { path: "/investor/discover", element: InvestorEventDiscovery },
              { path: "/investor/sponsorships", element: InvestorSponsorships },
              { path: "/investor/sponsorships/:eventId", element: InvestorSponsorshipRoom },
              { path: "/investor/events/:id/sponsor", element: <LegacyRoomRedirect /> },
              { path: "/investor/investments/:id", element: <LegacyRoomRedirect section="spend" /> },
              { path: "/investor/investments/:id/report", element: <LegacyRoomRedirect section="report" /> },
              { path: "/investor/portfolio", element: <Navigate to="/investor/sponsorships" replace /> },
            ],
          },
          { path: "*", loader: () => { throw new Response("Not found", { status: 404 }) } },
        ],
      },
    ],
  },
])
