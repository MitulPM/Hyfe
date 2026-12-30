import "../styles-carbon-execution.css";
import {PageHeader, DateTime} from "../components/patterns";
import {Form, redirect, useActionData, useLoaderData, useNavigation, type ActionFunctionArgs} from "react-router";
import {requireAuth, hasRole} from "../server/auth";
import {createClient} from "../server/db/supabase/server";
import {useReceiptForm} from "../components/use-receipt-form";
import {EventNavigation} from "../components/event-navigation";
import {Notice} from "../components/workspace-ui";
import {z} from "zod";
import {Bell} from "lucide-react";
export async function loader({request,params}:ActionFunctionArgs){
 const auth=await requireAuth(request);const db=createClient(request);
 if(!z.string().uuid().safeParse(params.eventId).success)throw new Response("Event not found",{status:404});
 const {data:event,error}=await db.from("events").select("id,title,owner_id,published_at,cancelled_at,judging_enabled").eq("id",params.eventId).maybeSingle();
 if(error||!event)throw new Response("Event not found",{status:404});
 const owner=event.owner_id===auth.user!.id&&hasRole(auth.profile,"organizer");
 const {data:registration}=await db.from("registrations").select("id").eq("event_id",event.id).eq("user_id",auth.user!.id).eq("status","registered").maybeSingle();
 if(!owner&&!registration)throw new Response("Updates unavailable",{status:404});
 if(new URL(request.url).pathname.startsWith("/organize")&&!owner)throw new Response("Updates unavailable",{status:404});
 const focus=z.string().uuid().safeParse(new URL(request.url).searchParams.get("update"));
 const [updates,exact]=await Promise.all([db.from("event_announcements").select("id,title,body,created_at").eq("event_id",event.id).order("created_at",{ascending:false}).order("id",{ascending:false}).limit(50),focus.success?db.from("event_announcements").select("id,title,body,created_at").eq("event_id",event.id).eq("id",focus.data).maybeSingle():{data:null,error:null}]);
 return {event,owner,updates:updates.data??[],focused:exact.data,focusRequested:focus.success,error:!!updates.error,requestKey:crypto.randomUUID()};
}
export async function action({request,params}:ActionFunctionArgs){
 await requireAuth(request);const form=await request.formData();
 const data=z.object({request_key:z.string().uuid(),title:z.string().trim().min(1).max(200),body:z.string().trim().min(1).max(5000)}).safeParse(Object.fromEntries(form.entries()));
 if(!data.success||!z.string().uuid().safeParse(params.eventId).success)return Response.json({error:"Provide a title and update."},{status:400});
 const {error}=await createClient(request).rpc("publish_my_event_update",{p_event:params.eventId,p_request:data.data.request_key,p_title:data.data.title,p_body:data.data.body});
 if(error)return Response.json({error:error.message},{status:400});return redirect("/organize/events/"+params.eventId+"/updates");
}
export default function EventUpdates(){const {event,owner,updates,focused,focusRequested,error,requestKey}=useLoaderData<typeof loader>();const action=useActionData() as {error?:string}|undefined;const pending=useNavigation().state!=="idle";const updateForm=useReceiptForm(requestKey,action?.error);return <section className="dashboard carbon-execution"><EventNavigation eventId={event.id} owner={owner} judging={event.judging_enabled} active="updates"/><PageHeader title="Event updates" context={event.title}/><div className="carbon-execution-split carbon-execution-updates" data-composer={owner&&event.published_at&&!event.cancelled_at?"true":"false"}>{owner&&event.published_at&&!event.cancelled_at&&<section className="carbon-execution-sheet"><h2>Send an update</h2><p className="settings-caption">In-app notification to registered participants. No email or read receipt.</p>{action?.error&&<p role="alert" className="settings-error">{action.error}</p>}<Form method="post" {...updateForm} className="settings-form"><input type="hidden" name="request_key" value={requestKey}/><label htmlFor="update-title">Title</label><input id="update-title" name="title" required maxLength={200}/><label htmlFor="update-body">Update</label><textarea id="update-body" name="body" required maxLength={5000}/><button className="ButtonTrigger" disabled={pending}>{pending?"Sending…":"Publish update"}</button></Form></section>}<section aria-label="Update history" className="carbon-execution-feed">{focusRequested&&(focused?<article className="carbon-execution-article" data-selected="true" aria-label="Selected update"><p className="feature-caption">Selected update · <DateTime value={focused.created_at}/></p><h2>{focused.title}</h2><p className="event-description">{focused.body}</p></article>:<Notice title="Update unavailable" description="The specific update is no longer accessible."/>) }{error?<Notice title="Updates unavailable" description="Try refreshing."/>:updates.length?<div className="overview-list">{updates.filter(u=>u.id!==focused?.id).map(u=><article key={u.id} className="carbon-execution-article"><p className="feature-caption"><DateTime value={u.created_at}/></p><h2>{u.title}</h2><p className="event-description">{u.body}</p></article>)}</div>:<Notice icon={Bell} title="No updates yet" description="Published organizer updates will appear here."/>}</section></div></section>}
