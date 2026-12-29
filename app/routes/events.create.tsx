import "../styles-carbon-event.css";
import { RouteForm } from "../components/route-form";
import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,useLoaderData,useNavigation,useBlocker,useBeforeUnload,
} from "react-router";
import { createEvent,updateEvent } from "../server/commands";
import {createClient} from "../server/db/supabase/server";
import { requireWorkspaceMode } from "../server/auth/workspace";
import {useEffect,useMemo,useRef,useState} from "react";
import {eventLocalInput,eventLocalToInstant,isEventZone,scheduleFields,scheduleLabels,type ScheduleField} from "../domain/event-time";

import {Button} from "../components/ui/button";
import {Input,Textarea,Select} from "../components/ui/input";
import {Field,FieldGroup,FormSection,ErrorSummary,DraftIndicator} from "../components/ui/field";
import {InlineError} from "../components/ui/feedback";
import {PageContainer,PageHeader,Grid,StickyActionBar,DateTime} from "../components/patterns";

export const loader=async({request,params}:ActionFunctionArgs)=>{
 const auth=await requireWorkspaceMode(request,"organizer");
 if(!params.eventId)return {event:null};
 const {data,error}=await createClient(request).from("events").select("*").eq("id",params.eventId).eq("owner_id",auth.user!.id).is("published_at",null).is("cancelled_at",null).maybeSingle();
 if(error||!data)throw new Response("Editable draft not found",{status:404});return {event:data};
};
export const action=async({request,params}:ActionFunctionArgs)=>{
 await requireWorkspaceMode(request,"organizer");
 const form=await request.formData();const result=params.eventId?await updateEvent(request,params.eventId,form):await createEvent(request,form);
 if(result.error||!("event" in result)||!result.event)return Response.json({error:result.error??"Event could not be saved.",issues:"issues" in result?result.issues:undefined},{status:"status" in result?result.status??400:400});
 return redirect(`/organize/events/${result.event.id}`);
};
type DraftEvent=Awaited<ReturnType<typeof loader>>["event"];
export default function CreateEvent(){
 const {event}=useLoaderData<typeof loader>()??{event:null};
 // Navigation to a different event gets its own editor; revalidation of the same
 // event must not silently advance the reviewed version of an unsaved draft.
 return <DraftRevisionBoundary key={event?.id??"new"} latestEvent={event}/>;
}
function DraftRevisionBoundary({latestEvent}:{latestEvent:DraftEvent}){
 const [reviewedEvent,setReviewedEvent]=useState(latestEvent);
 return <EventDraftEditor key={reviewedEvent?.version??"new"} event={reviewedEvent} latestEvent={latestEvent} reloadLatest={()=>setReviewedEvent(latestEvent)}/>;
}
function EventDraftEditor({event,latestEvent,reloadLatest}:{event:DraftEvent;latestEvent:DraftEvent;reloadLatest:()=>void}){
 const initialZone=event?.timezone??"UTC";
 const stale=!!event&&!!latestEvent&&event.version!==latestEvent.version;
 const [zone,setZone]=useState(initialZone),[dirty,setDirty]=useState(false),[submitting,setSubmitting]=useState(false);
 const [schedule,setSchedule]=useState(()=>Object.fromEntries(scheduleFields.map(field=>[field,eventLocalInput(event?.[field],initialZone)])) as Record<ScheduleField,string>);
 const review=useMemo(()=>scheduleFields.map(field=>({field,local:schedule[field],result:schedule[field]?eventLocalToInstant(schedule[field],zone):null})),[schedule,zone]);
 const nav=useNavigation(),pending=nav.state!=="idle",actionData=useActionData() as {error?:string;issues?:{fieldErrors?:Record<string,string[]>}}|undefined;
 const attempted=useRef(false);
 useEffect(()=>{if(nav.state==="idle"&&attempted.current){attempted.current=false;setSubmitting(false);}},[nav.state]);
 const blocker=useBlocker(({currentLocation,nextLocation})=>dirty&&!submitting&&!attempted.current&&currentLocation.pathname!==nextLocation.pathname);
 useEffect(()=>{if(blocker.state==="blocked"){if(window.confirm("Leave this draft? Unsaved changes will be lost."))blocker.proceed();else blocker.reset();}},[blocker]);
 useBeforeUnload(e=>{if(dirty&&!submitting&&!attempted.current){e.preventDefault();e.returnValue="";}});
 const errors=actionData?.issues?.fieldErrors??{},errorFor=(key:string)=>errors[key]?.join(". ");
 const issues=Object.entries(errors).flatMap(([key,messages])=>messages.map(message=>({fieldId:scheduleFields.includes(key as typeof scheduleFields[number])?key:"field-"+key,message})));
 return <PageContainer measure="form" className="carbon-event-page carbon-event-wizard"><PageHeader title={event?"Edit draft":"Create event"} context={<Link className="carbon-event-textlink" to="/organize/events">← My events</Link>} description="Create a private draft. Review it before publishing."/>
 <nav aria-label="Draft sections" className="carbon-event-stepnav"><a href="#event-details-step">1. Details</a><a href="#event-schedule-step">2. Schedule and eligibility</a><a href="#event-review-step">3. Review</a></nav>
 {stale&&<InlineError title="A newer draft is available" description="Your original draft and edits are still here. Load and review the newer draft before saving; your changes have not been applied." action={<Button variant="outline" type="button" disabled={pending} onClick={()=>{if(window.confirm("Load the newer draft? Unsaved changes will be lost."))reloadLatest();}}>Load latest draft</Button>}/>}
 {actionData?.error&&<InlineError title={actionData.error}/>}<ErrorSummary issues={issues} focusToken={actionData?JSON.stringify(actionData):undefined}/>
 <RouteForm method="post" onChange={()=>setDirty(true)} onSubmit={e=>{if(stale){e.preventDefault();return;}attempted.current=true;setSubmitting(true);}}><input type="hidden" name="schedule_basis" value="event-local"/>{event&&<input type="hidden" name="version" value={event.version}/>}
 <FormSection title="1. Event details" id="event-details-step">
 <Field label="Event title" id="field-title" required error={errorFor("title")}><Input name="title" defaultValue={event?.title??""} maxLength={200} placeholder="e.g. Summer Hackathon 2026"/></Field>
 <Field label="Summary" id="field-summary" optional error={errorFor("summary")}><Input name="summary" defaultValue={event?.summary??""} maxLength={500} placeholder="One-line description"/></Field>
 <Field label="Description" id="field-description" optional error={errorFor("description")}><Textarea name="description" defaultValue={event?.description??""} maxLength={5000} rows={5} placeholder="What should participants know?"/></Field>
 <Grid columns="form"><Field label="Mode" id="field-mode" error={errorFor("mode")}><Select name="mode" defaultValue={event?.mode??"in_person"}><option value="in_person">In person</option><option value="online">Online</option><option value="hybrid">Hybrid</option></Select></Field>
 <Field label="City" id="field-city" optional error={errorFor("city")}><Input name="city" defaultValue={event?.city??""} maxLength={100} placeholder="e.g. Berlin"/></Field>
 <Field label="Venue" id="field-venue" optional error={errorFor("venue")}><Input name="venue" defaultValue={event?.venue??""} maxLength={200} placeholder="e.g. Main Hall"/></Field></Grid>
 </FormSection>
 <FormSection title="2. Schedule and eligibility" id="event-schedule-step" description="Enter dates in the event’s named timezone. Changing the zone keeps the local clock values but changes their UTC instants.">
 <Field label="Event timezone" id="field-timezone" required error={errorFor("timezone")??(zone&&!isEventZone(zone)?"Choose a valid named timezone.":undefined)}><Input name="timezone" value={zone} onChange={e=>setZone(e.target.value)} list="event-timezones" maxLength={80}/></Field>
 <datalist id="event-timezones">{["UTC","Asia/Kolkata","Asia/Dubai","Asia/Singapore","Asia/Tokyo","Europe/London","Europe/Berlin","America/New_York","America/Los_Angeles","Australia/Sydney","Pacific/Auckland"].map(tz=><option key={tz} value={tz}/>)}</datalist>
 <Grid columns="form">{scheduleFields.map(field=><Field key={field} label={scheduleLabels[field]} id={field} error={errorFor(field)??(()=>{const r=review.find(x=>x.field===field)?.result;return r&&!r.ok?r.error:undefined})()}><Input name={field} value={schedule[field]} onChange={e=>setSchedule(old=>({...old,[field]:e.target.value}))} type="datetime-local" step="any"/></Field>)}</Grid>
 <Grid columns="form"><Field label="Participant capacity" id="field-capacity" error={errorFor("capacity")}><Input name="capacity" type="number" defaultValue={event?.capacity??100} min="1"/></Field>
 <Field label="Min team size" id="field-team_min" error={errorFor("team_min")}><Input name="team_min" type="number" defaultValue={event?.team_min??1} min="1"/></Field>
 <Field label="Max team size" id="field-team_max" error={errorFor("team_max")}><Input name="team_max" type="number" defaultValue={event?.team_max??4} min="1"/></Field></Grid>
 </FormSection>
 <FormSection title="3. Judging and review" id="event-review-step">
 <FieldGroup legend="Judging"><label className="flex gap-2 items-center"><input id="judging_enabled" name="judging_enabled" type="checkbox" defaultChecked={!!event?.judging_enabled}/> Enable judging</label></FieldGroup>
 <div className="carbon-event-surface"><h3>Schedule preview</h3><dl className="carbon-event-dl">{review.map(({field,result})=><div key={field} className="contents"><dt>{scheduleLabels[field]}</dt><dd>{!result?"Not set":result.ok?<><DateTime value={result.iso} zone={zone}/><small className="carbon-event-meta block">UTC · <time dateTime={result.iso}>{result.iso}</time></small></>:result.error}</dd></div>)}</dl></div><p>Save this private draft first. Publication is a separate action from the event workspace; its schedule, capacity and team limits must be valid.</p>
 </FormSection>
 <StickyActionBar sticky><DraftIndicator dirty={dirty} savedLabel={event?"Saved draft":undefined}/><Button type="submit" disabled={pending||stale}>{pending?(event?"Saving draft…":"Creating draft…"):event?"Save draft":"Create draft"}</Button></StickyActionBar>
 </RouteForm></PageContainer>;
}
