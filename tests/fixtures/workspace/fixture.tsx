/** Test-only component router. No hosted data, cookies, service requests or real writes. */
import React from "react";
import { createRoot } from "react-dom/client";
import { createMemoryRouter, RouterProvider, Outlet } from "react-router";
import { WorkspaceFrame } from "../../../app/routes/workspace-shell";
import Dashboard,{type DashboardData} from "../../../app/routes/app.dashboard";
import MyEvents from "../../../app/routes/app.events";
import EventUpdates from "../../../app/routes/event-updates";
import EventOutcomes from "../../../app/routes/event-outcomes";
import SubmissionDetail from "../../../app/routes/submissions.$submissionId";
import Professional from "../../../app/routes/professional";
import Organize from "../../../app/routes/app.organize";
import Judging from "../../../app/routes/app.judging";
import Projects from "../../../app/routes/app.submissions";
import Account from "../../../app/routes/app.me";
import Notifications from "../../../app/routes/notifications";
import Invitations from "../../../app/routes/invites";
import Conversations from "../../../app/routes/conversations";
import TeamCreate from "../../../app/routes/teams.create";
import Teams from "../../../app/routes/teams";
import EventDetail from "../../../app/routes/events.$slug";
import EventWorkspace from "../../../app/routes/app.event";
import Discovery from "../../../app/routes/events";
import CreateEvent from "../../../app/routes/events.create";
import JobPostings from "../../../app/routes/recruiter.jobs";
import Booths from "../../../app/routes/sponsor.booths";
import Reports from "../../../app/routes/reports";
import Rubrics from "../../../app/routes/rubrics";
import Login from "../../../app/routes/login";
import SubmissionCreate from "../../../app/routes/submissions.create";
import "../../../app/app.css";
import "../../../app/styles-workspace-base.css";
import "../../../app/styles-workspace.css";
const params=new URLSearchParams(location.search);const variant=params.get("state")??"populated";const empty=variant==="empty";const fail=variant==="error";const roles=variant==="organizer"?["organizer"]:variant==="roles"?["organizer","recruiter","sponsor"]:variant==="recruiter"?["recruiter"]:variant==="sponsor"?["sponsor"]:[];
const event={id:"fixture-event",slug:"fixture",title:variant==="long"?"International Interdisciplinary Civic Infrastructure and Community Resilience Design Challenge with a Very Long Event Name":"Signal / Build Weekend",summary:"Prototype tools for more connected communities.",description:"A disposable design fixture for reviewing an event with real-world length and details.\n\nTeams will collaborate on accessibility and civic technology ideas.",mode:"hybrid" as const,city:"Bengaluru",venue:"Studio A",timezone:"UTC",starts_at:"2030-03-09T04:30:00Z",ends_at:"2030-03-10T13:00:00Z",published_at:"2026-12-20T00:00:00Z",cancelled_at:null,owner_id:"fixture-organizer",team_min:2,team_max:4,capacity:100,judging_enabled:true};
const team={id:"fixture-team",name:"Team Circuit",event_id:event.id,events:event,team_members:[{user_id:"example",left_at:null},{user_id:"another",left_at:null}]};
const data:DashboardData={name:"Alex Rivera",roles,registered:empty||fail||roles.includes("organizer")?[]:[{id:"r",event_id:event.id,status:"registered",events:event}],owned:roles.includes("organizer")?[event]:[],teams:empty||fail?[]:[team],judges:empty||fail?[]:[{id:"j",event_id:event.id,status:"pending",events:event}],unread:fail?null:empty?0:2,errors:{events:fail,owned:fail,teams:fail,judges:fail,notifications:fail}};
const account=variant==="public"?null:{name:data.name,roles,identityKind:variant==="recruiter"?"recruiter" as const:variant==="sponsor"?"sponsor" as const:"student" as const,adultAttested:true};
const approval={account:account!,requested:variant==="pending",allowed:roles.includes("organizer")};
const noWrite=()=>({error:"This is a disposable visual test fixture; nothing was saved."});const note=empty?[]:[{id:"n",type:"team_invitation",resource_type:"team",resource_id:"not-displayed",created_at:"2026-12-25T00:00:00Z",read_at:null},{id:"n2",type:"event_update",resource_type:"event",resource_id:"not-displayed",created_at:"2026-12-24T00:00:00Z",read_at:"2026-12-25T00:00:00Z"}];
const router=createMemoryRouter([{path:"/login/:mode?",Component:Login},{path:"/",element:<WorkspaceFrame account={account}><Outlet/></WorkspaceFrame>,children:[
 {path:"app",Component:Dashboard,loader:()=>data},{path:"app/events",Component:MyEvents,loader:()=>data},{path:"organize",Component:Organize,loader:()=>({approval,data}),action:noWrite},{path:"organize/events",Component:Organize,loader:()=>({approval,data})},{path:"recruit",Component:Professional,loader:()=>({mode:"recruiter",approval:{...approval,allowed:roles.includes("recruiter")}}),action:noWrite},{path:"sponsor",Component:Professional,loader:()=>({mode:"sponsor",approval:{...approval,allowed:roles.includes("sponsor")}}),action:noWrite},{path:"app/judging",Component:Judging,loader:()=>data},{path:"app/submissions",Component:Projects,loader:()=>({teams:data.teams,submissions:empty?[]:[{id:"project",title:"Circuit",status:"draft",team_id:team.id}],unavailable:fail})},
 {path:"app/events/:eventId",Component:EventWorkspace,loader:()=>({event,owner:roles.includes("organizer"),registered:!roles.includes("organizer"),accepted:false,registeredCount:24,membership:empty?null:team,teamError:fail}),action:noWrite},
 {path:"organize/events/:eventId",Component:EventWorkspace,loader:()=>({event,owner:true,registered:false,accepted:false,registeredCount:24,membership:null,teamError:false}),action:noWrite},{path:"organize/events/:eventId/updates",Component:EventUpdates,loader:()=>({event,owner:true,updates:[{id:"fixture-update",title:"Doors open at 9 AM",body:"Bring a laptop and your team workspace link. Doors open at 9 AM IST.",created_at:"2026-12-25T00:00:00Z"}],error:false,requestKey:"fixture-request"}),action:noWrite},
 {path:"app/events/:eventId/updates",Component:EventUpdates,loader:()=>({event,owner:false,updates:[{id:"fixture-update",title:"Doors open at 9 AM",body:"Bring a laptop and your team workspace link.",created_at:"2026-12-25T00:00:00Z"}],error:false,requestKey:"fixture"})},
 {path:"organize/events/:eventId/outcomes",Component:EventOutcomes,loader:()=>({event:{...event,ends_at:"2026-12-25",judging_enabled:false,version:3},owner:true,snapshots:[{event_version:3,published_at:"2026-12-26",registrations:31,teams:8,submitted_projects:7,judging_enabled:false}],error:false}),action:noWrite},
 {path:"submissions/:submissionId",Component:SubmissionDetail,loader:()=>({submission:{id:"fixture-project",event_id:event.id,title:"Circuit prototype",description:"A prototype for accessible local communities.",repo_url:"https://example.test/project",demo_url:"",status:"draft",version:3,events:{title:event.title,submission_deadline:"2030-03-10T12:00:00Z"}},mayEdit:true,history:[{version:2,recorded_at:"2026-12-25"}],historyError:false,mode:"participant"}),action:noWrite},
 {path:"events",Component:Discovery,loader:()=>({results:variant==="slow"?new Promise(resolve=>setTimeout(()=>resolve({events:[event],error:null}),1500)):{events:empty?[]:[event,{...event,id:"fixture2",slug:"fixture2",title:"Open Systems Sprint",mode:"online",city:"",summary:"Design and build tools for open infrastructure."}],error:fail?"fixture error":null},city:"",mode:""})},
 {path:"organize/events/new",Component:CreateEvent,loader:()=>({event:null}),action:noWrite},{path:"events/:slug",Component:EventDetail,loader:()=>({event,error:null,registration:variant==="public"?null:data.registered[0]?{status:"registered",registered_at:"2026-12-22"}:null,regError:null,signedIn:!!account,participantEligible:!!account,isOwner:roles.includes("organizer"),isSponsor:roles.includes("sponsor")}),action:noWrite},
 {path:"teams",Component:Teams,loader:()=>({teams:empty?[]:[team],error:fail?"fixture error":null,organized:null,event:null})},{path:"teams/create",Component:TeamCreate,loader:()=>({events:empty?[]:[event],selected:""}),action:noWrite},{path:"teams/:teamId",element:<section className="dashboard"><h1>Team Circuit</h1><p>Navigation target in visual fixture.</p></section>},
 {path:"submissions/create",Component:SubmissionCreate,loader:()=>({teams:data.teams,selected:""}),action:noWrite},{path:"notifications",Component:Notifications,loader:()=>({notifications:note,error:fail?"fixture error":null}),action:noWrite},
 {path:"invites",Component:Invitations,loader:()=>({invites:empty?[]:[{id:"i",team_id:team.id,idempotency_key:"fixture-key",created_at:"2026-12-25",teams:team,profiles:{display_name:"Casey"},events:event}],error:fail?"fixture error":null}),action:noWrite},{path:"conversations",Component:Conversations,loader:()=>({conversations:empty?[]:[{id:"c",event_id:event.id,type:"team",created_at:"2026-12-25",events:event}],error:fail?"fixture error":null})},
 {path:"app/me",Component:Account,loader:()=>({user:{email:"alex@example.test"},profile:{identity_kind:"student",display_name:data.name,headline:"Building at the intersection of design and code",role_grants:roles.map(role=>({role,revoked_at:null})),privacy_settings:{talent_visible:false,recruiter_contact_consent:false}},error:null}),action:noWrite},
 {path:"recruiter/jobs",Component:JobPostings,loader:()=>({postings:empty?[]:[{id:"job",title:"Product engineering intern",status:"draft",location:"Remote",remote_allowed:true,employment_type:"internship",created_at:"2026-12-22",published_at:null}],error:null})},{path:"sponsor/booths",Component:Booths,loader:()=>({booths:[{id:"booth",event_id:event.id,booth_number:"B14",status:"confirmed",tier_id:"tier",events:event,sponsor_tiers:{name:"Community sponsor",price_cents:0,currency:"USD"}}],error:null})},{path:"reports",Component:Reports,loader:()=>({eventId:event.id,reports:[{id:"report",report_type:"final",published:true,generated_at:"2026-12-22",published_at:"2026-12-23",event_report_entries:[{submission_id:"s",total_score:82,max_possible_score:100,rank:1,submissions:{title:"Circuit"}}]}],error:null})},{path:"rubrics",Component:Rubrics,loader:()=>({eventId:event.id,rubrics:[{id:"rubric",name:"Impact rubric",description:"Evaluate impact and feasibility",max_score:100,is_active:true,rubric_criteria:[{id:"criterion",name:"Community impact",max_points:50,weight:1}]}],error:null})},{path:"*",element:<section className="dashboard"><h1>Navigation target</h1><p>Out of this fixture’s test scope.</p></section>}
 ]}],{initialEntries:[params.get("path")??"/app"]});
createRoot(document.getElementById("main-content")!).render(<><div className="fixture-label" style={{background:"#262f24",color:"#e8f4d3",font:"12px system-ui",padding:"6px 12px",textAlign:"center"}}>Synthetic visual fixture · no real account or live writes</div><RouterProvider router={router}/></>);
