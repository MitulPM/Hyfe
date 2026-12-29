import React from "react";
import {describe,it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {createMemoryRouter,RouterProvider} from "react-router";
import {
 Agenda,AppliedFilters,Breadcrumbs,CollectionStatus,CollectionToolbar,ContextNav,DataTable,DateOnly,DateTime,DetailInspector,Grid,PageContainer,PageHeader,Pager,RecordLink,RecordList,Section,SplitPane,StickyActionBar,Timeline,
 collectionHref,dateOnlyLabel,parseInstant,relativeTimeLabel,formatDuration
} from "../../app/components/patterns";
import type {ReactNode} from "react";

function render(node:ReactNode){const router=createMemoryRouter([{path:"*",element:node}],{initialEntries:["/app/events?event=abc"]});return renderToStaticMarkup(<RouterProvider router={router}/>)}
describe("Carbon route layout and wayfinding",()=>{
 it("does not create nested main landmarks or fake tab widgets",()=>{
  const html=render(<PageContainer><PageHeader title="Current event" id="content-title" actions={<button>Open event</button>}/><Breadcrumbs items={[{id:"events",label:"My events",to:"/app/events"},{id:"event",label:"Current event"}]}/><ContextNav label="Event navigation" active="overview" items={[{id:"overview",label:"Overview",to:"/app/events/abc"},{id:"teams",label:"Teams",to:"/teams?event=abc"}]}/><Section title="Your schedule"><Grid columns="attention">Real fixture content</Grid></Section></PageContainer>);
  expect(html).not.toContain("<main");expect(html).toContain('<h1 id="content-title" tabindex="-1">Current event</h1>');expect(html).toContain('aria-current="page"');expect(html).toContain('aria-label="Event navigation"');expect(html).not.toContain('role="tab"');expect(html).toContain('href="/teams?event=abc"');
 });
 it("uses an addressable detail and explicit back route, not a second modal",()=>{
  const html=render(<SplitPane queueLabel="Project queue" detailActive queue={<RecordLink to="/project/one">One</RecordLink>} detail={<DetailInspector title="Project one" backTo="/projects?q=alpha" backLabel="Back to projects">Evidence</DetailInspector>}/>);
  expect(html).toContain('data-detail-active="true"');expect(html).toContain('href="/projects?q=alpha"');expect(html).not.toContain('role="dialog"');
  expect(render(<SplitPane queue="Queue" detail="Unselected detail"/>)).not.toContain("Unselected detail");
  expect(render(<StickyActionBar><button>Save</button></StickyActionBar>)).toContain('data-sticky="false"');
 });
});
describe("Native bounded collections",()=>{
 it("preserves validated filters and clears a stale cursor on new query; does not accept external paths",()=>{
  const current=new URLSearchParams({event:"abc",workspace:"organizer",q:"alpha",cursor:"old",focus:"record"});
  expect(collectionHref("/teams",current,{q:"新 item"})).toBe("/teams?event=abc&workspace=organizer&q=%E6%96%B0+item");
  expect(collectionHref("/teams",current,{q:null})).toBe("/teams?event=abc&workspace=organizer");
  expect(collectionHref("/teams",current,{q:"alpha"})).toContain("cursor=old");
  expect(collectionHref("/teams",current,{cursor:"next"},[])).toContain("cursor=next");
  expect(()=>collectionHref("//outside.example",current,{})).toThrow();
  expect(()=>collectionHref("/a\n",current,{})).toThrow();
 });
 it("renders one GET form with actual query, one scoped toolbar, applied filters and no false total",()=>{
  const html=render(<><CollectionToolbar action="/teams" search={{label:"Find teams",value:"alpha"}} hidden={{event:"abc",workspace:"organizer"}} filters={<label>Status<select name="status"><option value="active">Active</option></select></label>} clearTo="/teams?event=abc"/><AppliedFilters filters={[{id:"status",label:"Active",removeTo:"/teams?event=abc"}]}/><CollectionStatus>Showing 25 records</CollectionStatus></>);
  expect(html.match(/<form /g)).toHaveLength(1);expect(html).toContain('method="get"');expect(html).toContain('name="q"');expect(html).toContain('name="workspace" value="organizer"');expect(html).toContain("Showing 25 records");expect(html).toContain('aria-label="Remove filter Active"');
  expect(render(<CollectionStatus pending>0 records</CollectionStatus>)).toContain("Updating results…");
 });
 it("native table has caption, scoped headers, sort link and independently named row actions",()=>{
  const rows=Array.from({length:25},(_,i)=>({id:String(i),name:"Very long name "+String(i).repeat(60),status:"Registered"}));
  const html=render(<DataTable columns={[
   {id:"name",label:"Participant",rowHeader:true,cell:r=><RecordLink to={"/people/"+r.id} current={r.id==="0"}>{r.name}</RecordLink>,sort:{to:"/people?sort=name",direction:"ascending"}},
   {id:"status",label:"Status",cell:r=><><span>{r.status}</span><button aria-label={"Inspect "+r.id}>Inspect</button></>}
  ]} rows={rows} getKey={r=>r.id} caption="Current participants"/>);
  expect(html).toContain("<caption>Current participants</caption>");expect(html).toContain('scope="row"');expect(html).toContain('aria-sort="ascending"');expect(html).toContain('aria-label="Inspect 24"');expect(html.match(/<tr/g)).toHaveLength(26);expect(html).not.toContain('role="grid"');expect(html).not.toContain('role="row"');
  expect(render(<RecordList items={[]} getKey={()=>""} renderItem={()=>null} empty="No visible records" label="Records"/>)).toContain("No visible records");
  expect(render(<RecordList items={[{id:"1"}]} getKey={r=>r.id} renderItem={r=><RecordLink to={"/records/"+r.id}>One record</RecordLink>} label="Records"/>)).toContain('aria-label="Records"');
  expect(render(<Pager previous="/list?page=1&q=x" next="/list?page=3&q=x" current="Page 2"/>)).toContain('href="/list?page=3&amp;q=x"');
  expect(render(<Pager current="Page 1"/>)).toBe("");
 });
});
describe("Explicit temporal interfaces",()=>{
 it("distinguishes qualified instants, dates and unknown values independent of host clock",()=>{
  expect(parseInstant("2030-01-01T10:00:00")).toBeNull();expect(parseInstant("2030-02-30T10:00:00Z")).toBeNull();expect(parseInstant("2030-01-01T10:00:00+05:30")).toBe(Date.parse("2030-01-01T04:30:00Z"));
  expect(dateOnlyLabel("2030-01-01")).toBe("1 Jan 2030");expect(dateOnlyLabel("2030-02-30")).toBeNull();
  const html=render(<><DateTime value="2030-01-01T23:55:00Z" zone="Asia/Kolkata"/><DateOnly value="2030-01-01"/><DateTime value={null}/></>);
  expect(html).toContain("2 Jan 2030");expect(html).toContain("Asia/Kolkata");expect(html).toContain('dateTime="2030-01-01"');expect(html).toContain("Not available");
  expect(relativeTimeLabel(60000,0)).toBe("in 1 minute");expect(formatDuration(null)).toBeNull();expect(formatDuration(3665)).toBe("1 hr 1 min 5 sec");
 });
 it("renders ordered supplied agenda/timeline states and accessible absolute time",()=>{
  const html=render(<><Agenda items={[{id:"a",label:"Interview proposal",start:"2030-01-01T10:00:00Z",end:"2030-01-01T10:30:00Z",zone:"UTC",status:"Proposed"}]}/><Timeline items={[{id:"a",label:"Project draft",state:"done",stateLabel:"Saved",instant:"2030-01-01T10:00:00Z"},{id:"b",label:"Judging",state:"unknown",instant:null}]}/></>);
  expect(html).toContain('aria-label="Agenda"');expect(html).toContain('aria-label="Timeline"');expect(html).toContain("Proposed");expect(html).toContain("Saved");expect(html).toContain("Unknown");expect(html).toContain('dateTime="2030-01-01T10:30:00.000Z"');
 });
});
