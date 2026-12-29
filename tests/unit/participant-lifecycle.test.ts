import {describe,it,expect} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {createMemoryRouter,RouterProvider} from "react-router";
import {eventTrack,teamFormationAvailable,submissionWindowAvailable,chooseFocus} from "../../app/domain/event-journey";
import EventWorkspace from "../../app/routes/app.event";
import Projects from "../../app/routes/app.submissions";
import MyEvents from "../../app/routes/app.events";
import CreateTeam from "../../app/routes/teams.create";
import Organize from "../../app/routes/app.organize";
const now=Date.parse("2030-03-09T00:00:00Z");
const event={id:"event-1",title:"Spring build",slug:"spring-build",summary:"Synthetic test",mode:"online",city:"Test city",venue:"",timezone:"UTC",owner_id:"owner",published_at:"2030-03-07T00:00:00Z",cancelled_at:null,starts_at:"2030-03-09T09:00:00Z",ends_at:"2030-03-10T15:00:00Z",registration_opens_at:"2030-03-07T00:00:00Z",registration_closes_at:"2030-03-09T08:00:00Z",submission_deadline:"2030-03-10T14:00:00Z",judging_enabled:false,capacity:40,team_min:1,team_max:4};
const team={id:"team-1",name:"Team 1",event_id:event.id,events:event};
const ended={...event,id:"ended",title:"Prior event",ends_at:"2030-03-08T15:00:00Z",submission_deadline:"2030-03-08T14:00:00Z"};
const cancelled={...event,id:"cancelled",title:"Cancelled event",cancelled_at:"2030-03-08T00:00:00Z"};
const draft={...event,id:"draft",title:"Private draft",published_at:null};
function render(Component:()=>any,path:string,loaderData:unknown){
 const router=createMemoryRouter([{id:"subject",path,Component}],{initialEntries:[path],hydrationData:{loaderData:{subject:loaderData}}});
 return renderToStaticMarkup(createElement(RouterProvider,{router}));
}
function overview(overrides:Record<string,unknown>={}){return render(EventWorkspace,"/app/events/event-1",{event,owner:false,registered:true,accepted:false,membership:null,project:null,operations:null,teamError:false,projectError:false,publishingPaused:false,now,...overrides});}
describe("lifecycle availability",()=>{
 it("does not advertise writes for cancelled, expired or unknown submission deadlines",()=>{
  expect(teamFormationAvailable(event,now)).toBe(true);expect(teamFormationAvailable(ended,now)).toBe(false);expect(teamFormationAvailable(cancelled,now)).toBe(false);
  expect(teamFormationAvailable({...event,ends_at:"bad date"},now)).toBe(false);expect(submissionWindowAvailable({...event,submission_deadline:null},now)).toBe(false);
  expect(submissionWindowAvailable(draft,now)).toBe(false);expect(submissionWindowAvailable(cancelled,now)).toBe(false);
  expect(submissionWindowAvailable(event,Date.parse(event.submission_deadline))).toBe(true);
 });
 it("groups cancelled/ended separately from drafts and current records",()=>{
  expect([eventTrack(draft,now),eventTrack(event,now),eventTrack(ended,now),eventTrack(cancelled,now)]).toEqual(["draft","active","history","history"]);
  expect(chooseFocus([{...event,ends_at:new Date(now).toISOString()}],now)).toBeUndefined();
 });
});
describe("ordinary workspace lifecycle views",()=>{
 it("open participant event requires a team before a project can be created",()=>{
  const html=overview();expect(html).toContain('href="/teams/create?event=event-1"');expect(html).toContain("Join or form a team");expect(html).not.toContain('href="/submissions/create');
 });
 it("links the current team directly to an exact project draft and retains submitted evidence",()=>{
  const html=overview({membership:team});expect(html).toContain('href="/submissions/create?event=event-1&amp;team=team-1"');
  const retained=overview({event:cancelled,membership:team,project:{id:"receipt",title:"Retained submitted project",status:"submitted"}});expect(retained).toContain('href="/submissions/receipt"');expect(retained).not.toContain('href="/submissions/create');
 });
 it("closed events and unknown team data do not prompt new team/project writes",()=>{
  const closed=overview({event:ended});expect(closed).toContain("Team formation is closed");expect(closed).not.toContain('href="/teams/create');
  const failed=overview({teamError:true});expect(failed).toContain("Team status unavailable");expect(failed).not.toContain('href="/teams/create');expect(failed).not.toContain('href="/submissions/create');
 });
 it("projects keep withdrawn evidence apart from the active submission for the same team",()=>{
  const base={team_id:team.id,event_id:event.id};
  const html=render(Projects,"/app/submissions",{now,teams:[team],submissions:[{...base,id:"withdrawn",status:"withdrawn",title:"Old version"},{...base,id:"submitted",status:"submitted",title:"Current project"}],unavailable:false});
  expect(html).toContain('href="/submissions/submitted"');expect(html).toContain('href="/submissions/withdrawn"');expect(html).toContain("Withdrawn projects");expect(html).not.toContain('href="/submissions/create');
 });
 it("closed-team project list links back to the event instead of a dead-end create form",()=>{
  const html=render(Projects,"/app/submissions",{now,teams:[{...team,events:ended}],submissions:[],unavailable:false});
  expect(html).toContain("No project · submissions closed");expect(html).not.toContain('href="/submissions/create');
 });
 it("participant events separate history without losing historical links",()=>{
  const html=render(MyEvents,"/app/events",{now,registered:[{id:"one",events:event},{id:"two",events:cancelled}],errors:{events:false}});
  expect(html).toContain("Current events");expect(html).toContain("Event history");expect(html).toContain('href="/app/events/cancelled"');
 });
 it("team creation shows a scoped deterministic form and avoids unknown eligibility",()=>{
  const html=render(CreateTeam,"/teams/create",{events:[event],selected:event.id});expect(html).toContain("Team details");expect(html).toContain("Review invitations instead");
  const failed=render(CreateTeam,"/teams/create",{events:[],selected:"",unavailable:true});expect(failed).toContain("Your registrations couldn’t load");expect(failed).not.toContain("Team details");
 });
 it("organizer sees present work, drafts and retained history in separate groups",()=>{
  const html=render(Organize,"/organize",{approval:{allowed:true},now,data:{now,owned:[ended,draft,event],unread:0,errors:{owned:false}}});
  expect(html).toContain("Published events");expect(html).toContain("Private drafts");expect(html).toContain("Event history");expect(html).toContain('href="/organize/events/ended"');
 });
});
