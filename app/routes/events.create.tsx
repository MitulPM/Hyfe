import { RouteForm } from "../components/route-form";
import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,useLoaderData,useNavigation,
} from "react-router";
import { createEvent,updateEvent } from "../server/commands";
import {createClient} from "../server/db/supabase/server";
import { requireWorkspaceMode } from "../server/auth/workspace";
import {useState} from "react";
import {eventLocalInput,isEventZone,scheduleFields,scheduleLabels} from "../domain/event-time";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";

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
export default function CreateEvent() {
	const {event}=useLoaderData<typeof loader>()??{event:null};
 const initialZone=event?.timezone??"UTC";
 const [zone,setZone]=useState(initialZone);
 const pending=useNavigation().state!=="idle";
 const actionData = useActionData() as { error?: string; issues?: { fieldErrors?: Record<string, string[]> } } | undefined;

	return (
		<div className="min-h-screen flex flex-col">

			<div className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">{event?"Edit draft":"Create event"}</h1>
					<p className="text-muted-text mt-2">
						Create a draft hackathon. Publish it when ready — participants can only see
						published events.
					</p>
				</div>

				{actionData?.error && (
					<div role="alert" className="mb-6 p-4 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-sm">
						{actionData.error}
						{actionData?.issues && (
							<ul className="mt-2 text-xs list-disc list-inside text-destructive-dark">
								{Object.entries(actionData.issues.fieldErrors || {}).map(([field, msgs]) => (
									<li key={field}>
										{scheduleLabels[field as keyof typeof scheduleLabels]??field.replaceAll("_"," ")}: {(msgs as string[]).join(", ")}
									</li>
								))}
							</ul>
						)}
					</div>
				)}

				<RouteForm method="post"><input type="hidden" name="schedule_basis" value="event-local"/>{event&&<input type="hidden" name="version" value={event.version}/>}
					<Card className="p-6">
						<CardHeader>
							<CardTitle>Event details</CardTitle>
							<CardDescription>
								All fields can be edited before publishing. Once published, the event
								is visible to participants.
							</CardDescription>
						</CardHeader>
						<CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<div className="col-span-2 md:col-span-1">
								<Label htmlFor="field-title">Event title</Label>
								<Input id="field-title"
									name="title" defaultValue={event?.title??""}
									placeholder="e.g. Summer Hackathon 2026"
									required
								/>
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label htmlFor="field-summary">Summary</Label>
								<Input id="field-summary" name="summary" defaultValue={event?.summary??""} placeholder="One-line description" />
							</div>
							<div className="col-span-2">
								<Label htmlFor="field-description">Description</Label>
								<textarea id="field-description" name="description" defaultValue={event?.description??""} placeholder="What should participants know?" rows={5} className="w-full mt-2" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label htmlFor="field-mode">Mode</Label>
								<select id="field-mode" name="mode" defaultValue={event?.mode??"in_person"} className="w-full"><option value="in_person">In person</option><option value="online">Online</option><option value="hybrid">Hybrid</option></select>
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label htmlFor="field-city">City</Label>
								<Input id="field-city" name="city" defaultValue={event?.city??""} placeholder="e.g. Berlin" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label htmlFor="field-venue">Venue</Label>
								<Input id="field-venue" name="venue" defaultValue={event?.venue??""} placeholder="e.g. Main Hall" />
							</div>
       <fieldset className="col-span-2 grid grid-cols-1 md:grid-cols-2 gap-5 event-schedule-form"><legend className="text-lg font-semibold">Schedule</legend>
        <div className="col-span-1 md:col-span-2"><Label htmlFor="field-timezone">Event timezone</Label><Input id="field-timezone" name="timezone" value={zone} onChange={e=>setZone(e.target.value)} list="event-timezones" maxLength={80} required aria-describedby="event-timezone-hint" aria-invalid={!!zone&&!isEventZone(zone)}/>
         <datalist id="event-timezones">{["UTC","Asia/Kolkata","Asia/Dubai","Asia/Singapore","Asia/Tokyo","Europe/London","Europe/Berlin","America/New_York","America/Los_Angeles","Australia/Sydney","Pacific/Auckland"].map(tz=><option key={tz} value={tz}/>)}</datalist>
         <p id="event-timezone-hint" className="settings-caption mt-2">Enter all dates in this event’s local time. Changing the timezone keeps the entered clock times but changes their actual UTC instants. You can use UTC or a named timezone such as Asia/Kolkata.</p>
         {zone&&!isEventZone(zone)&&<p className="settings-error">Choose a valid named timezone.</p>}
        </div>
        {scheduleFields.map(field=><div key={field} className="min-w-0"><Label htmlFor={field}>{scheduleLabels[field]}</Label><Input id={field} name={field} defaultValue={eventLocalInput(event?.[field],initialZone)} type="datetime-local" step="any" aria-invalid={!!actionData?.issues?.fieldErrors?.[field]} aria-describedby="event-timezone-hint"/></div>)}
       </fieldset>
							<div className="col-span-2 md:col-span-1">
								<Label htmlFor="field-capacity">Participant capacity</Label>
								<Input id="field-capacity" name="capacity" type="number" defaultValue={event?.capacity??100} min="1" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label htmlFor="field-team_min">Min team size</Label>
								<Input id="field-team_min" name="team_min" type="number" defaultValue={event?.team_min??1} min="1" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label htmlFor="field-team_max">Max team size</Label>
								<Input id="field-team_max" name="team_max" type="number" defaultValue={event?.team_max??4} min="1" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<div className="flex items-center gap-2">
									<input
										id="judging_enabled"
										name="judging_enabled"
										type="checkbox"
										className="rounded border-input bg-background"
										defaultChecked={!!event?.judging_enabled}
									/>
									<label htmlFor="judging_enabled" className="text-sm">
										Enable judging
									</label>
								</div>
							</div>
						</CardContent>
						<CardFooter className="flex justify-end">
							<Button type="submit" className="w-auto" disabled={pending}>
								{event?"Save draft":"Create draft"}
							</Button>
						</CardFooter>
					</Card>
				</RouteForm>
			</div>
		</div>
	);
}
