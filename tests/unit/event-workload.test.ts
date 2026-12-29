import {describe,expect,it} from "vitest";
import {eventOperationsSchema,eventWorkload,observedDuration} from "../../app/domain/event-operations";
import {counts,createLabState} from "../../app/admin-lab/state";
const sample={registrations_active:4,registrations_cancelled:1,participants_without_team:1,teams_active:2,projects_draft:1,projects_submitted:1,projects_withdrawn:2,updates:1,workload:{participants_without_project:0,participants_with_draft:1,participants_with_submission:2,teams_without_project:0,teams_with_draft:1,teams_with_submission:1,join_samples:3,median_join_seconds:180,submission_samples:1,median_submission_seconds:600}};
describe("scoped current owner workload",()=>{
 it("accepts exact partition totals and preserves all existing metrics",()=>{
  expect(eventWorkload(eventOperationsSchema.parse(sample))).toEqual(sample.workload);
 });
 it("keeps existing counts when extension is missing or corrupt",()=>{
  const {workload,...legacy}=sample;
  expect(eventOperationsSchema.parse(legacy)).toEqual(legacy);
  expect(eventWorkload(legacy)).toBeNull();
  for(const patch of [{participants_with_submission:4},{teams_with_draft:2},{join_samples:10},{median_join_seconds:null},{submission_samples:0},{median_submission_seconds:-1}]){
   const invalid=eventOperationsSchema.parse({...sample,workload:{...workload,...patch}});
   expect(invalid.registrations_active).toBe(4);expect(eventWorkload(invalid)).toBeNull();
  }
 });
 it("distinguishes absent samples from observed very short intervals",()=>{
  expect(observedDuration(null,0)).toBe("No observed samples");expect(observedDuration(0,1)).toBe("<1 sec · 1 sample");expect(observedDuration(180,3)).toBe("3 min · 3 samples");
 });
 it("synthetic fixture obeys the same current cohort contract after a project is submitted or withdrawn",()=>{
  const state=createLabState(),event=state.events[0],project=state.projects.find(p=>p.event_id===event.id)!;
  const initial=eventWorkload(counts(state,event.id));expect(initial?.participants_with_draft).toBe(1);expect(initial?.teams_with_draft).toBe(1);
  project.status="submitted";project.submitted_at=project.created_at;
  const submitted=eventWorkload(counts(state,event.id));expect(submitted?.participants_with_submission).toBe(1);expect(submitted?.submission_samples).toBe(1);
  project.status="withdrawn";const withdrawn=eventWorkload(counts(state,event.id));expect(withdrawn?.teams_without_project).toBe(1);expect(withdrawn?.participants_without_project).toBe(1);expect(withdrawn?.submission_samples).toBe(0);
 });
});
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {createMemoryRouter,RouterProvider} from "react-router";
import EventWorkspace from "../../app/routes/app.event";
function cockpit(operations:unknown,owner=true){
 const e={id:"event-workload",title:"Synthetic event",slug:"event-workload",summary:"",mode:"online",city:"",venue:"",timezone:"UTC",starts_at:"2030-01-01T10:00:00Z",ends_at:"2030-01-02T10:00:00Z",registration_opens_at:"2029-12-31T00:00:00Z",registration_closes_at:"2030-01-01T09:00:00Z",submission_deadline:"2030-01-02T09:00:00Z",published_at:"2029-12-30T00:00:00Z",cancelled_at:null,team_min:1,team_max:4,capacity:30,judging_enabled:false};
 const router=createMemoryRouter([{id:"cockpit",path:"/organize/events/:eventId",Component:EventWorkspace}],{initialEntries:["/organize/events/"+e.id],hydrationData:{loaderData:{cockpit:{event:e,owner,registered:!owner,accepted:false,membership:null,project:null,operations,teamError:false,projectError:false,publishingPaused:false,now:Date.parse("2030-01-01T11:00:00Z")}}}});
 return renderToStaticMarkup(createElement(RouterProvider,{router}));
}
it("renders actionable scoped workload, sample counts, and explicit unavailable state on the ordinary owner route only",()=>{
 const rendered=cockpit(sample);
 expect(rendered).toContain("Current active teams");expect(rendered).toContain("Registration to current team · median");expect(rendered).toContain("3 min · 3 samples");
 expect(rendered).toContain('href="/submissions?event=event-workload&amp;workspace=organizer&amp;status=draft"');
 expect(rendered).toContain("Not first-team time, attendance");
 expect(cockpit({...sample,workload:null})).toContain("Detailed workload and observed times unavailable");
 expect(cockpit(sample,false)).not.toContain("Observed completion times");
});
