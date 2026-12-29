import {Form,Link,redirect,useActionData,useLoaderData,useNavigation,type LoaderFunctionArgs,type ActionFunctionArgs} from "react-router";
import {useState} from "react";
import {z} from "zod";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {createClient} from "../server/db/supabase/server";
import {Heading,Notice} from "../components/workspace-ui";
import {loadTalent} from "../server/queries/stage-b-recruitment";
import {safeId,mutationError,requestIsSameSite} from "../domain/stage-b-recruitment";
import {eventLocalToInstant,eventTimeLabel} from "../domain/event-time";
export async function loader({request,params}:LoaderFunctionArgs){
 await requireWorkspaceMode(request,"recruiter");const candidate=safeId(params.candidateId);
 if(!candidate)throw new Response("Profile unavailable",{status:404});
 return {...await loadTalent(request,{candidate}),key:crypto.randomUUID(),candidate};
}
export async function action({request,params}:ActionFunctionArgs){
 await requireWorkspaceMode(request,"recruiter");if(!requestIsSameSite(request))return {error:"Invalid request."};
 const candidate=safeId(params.candidateId),f=await request.formData();if(!candidate)return {error:"Profile unavailable."};
 const client=createClient(request);const intent=f.get("intent");
 if(intent==="save"||intent==="remove"){const {error}=await client.rpc("set_my_shortlist",{p_candidate:candidate,p_saved:intent==="save"});return {error:mutationError(error)};}
 const p=z.object({key:z.string().uuid(),start:z.string(),end:z.string(),timezone:z.string().trim().min(1).max(80),message:z.string().trim().max(500)}).safeParse({key:f.get("key"),start:f.get("start"),end:f.get("end"),timezone:f.get("timezone"),message:f.get("message")??""});
 if(intent!=="propose"||!p.success)return {error:"Enter valid proposal details."};
 const start=eventLocalToInstant(p.data.start,p.data.timezone),end=eventLocalToInstant(p.data.end,p.data.timezone);
 if(!start.ok)return {error:start.error};if(!end.ok)return {error:end.error};
 if(Date.parse(end.iso)<=Date.parse(start.iso))return {error:"The interview must end after it starts."};
 const {data,error}=await client.rpc("propose_my_interview",{p_candidate:candidate,p_key:p.data.key,p_start:start.iso,p_end:end.iso,p_timezone:p.data.timezone,p_message:p.data.message});
 if(error||!safeId(data))return {error:mutationError(error)??"Could not send proposal."};
 throw redirect("/recruit/pipeline?focus="+data);
}
export default function CandidateProfile(){
 const data=useLoaderData<typeof loader>(),a=useActionData<typeof action>(),busy=useNavigation().state!=="idle";const [key]=useState(data.key);const t=data.items[0];
 return <main className="dashboard space-y-6"><Link to="/recruit/talent" className="workspace-secondary">← Back to talent</Link>{!t?<Notice title="Profile unavailable" description="This profile may be private or no longer eligible for discovery."/>:<><Heading kicker="Talent • Published work" title={t.display_name} description={t.headline??"Participant" } action={<Form method="post"><button className="workspace-secondary" name="intent" value={t.shortlisted?"remove":"save"} disabled={busy}>{t.shortlisted?"Remove from shortlist":"Shortlist"}</button></Form>}/>{a?.error&&<p role="alert" className="text-destructive-dark">{a.error}</p>}
 <div className="settings-grid"><section className="dash-panel"><h2>Published or organizer-reviewed project evidence</h2><p className="settings-caption">Event results may contain only aggregate counts. A reviewed label is neither a rank nor a public project listing.</p>{t.projects.map((p,i)=><div className="border-t border-border py-4" key={p.event_id+"-"+i}><h3 className="font-semibold break-words">{p.project_title}</h3><p>{p.event_title}</p><p className="settings-caption">Published {eventTimeLabel(p.published_at,"UTC",false)}</p><Link className="workspace-secondary mt-2" to={"/events/"+encodeURIComponent(p.event_slug)+"/results"}>Event outcomes ↗</Link></div>)}<h2 className="mt-4">Self-reported skills</h2><p>{t.skills.length?t.skills.join(" · "):"No skills shared."}</p></section>
 <section className="dash-panel"><h2>Request an interview</h2>{!t.contact_allowed?<p className="settings-caption">They allow discovery, but have not opted in to interview requests.</p>:<><p className="settings-caption">Send a proposed time. It remains unconfirmed until the participant accepts the exact interval.</p><Form method="post" className="settings-form"><input type="hidden" name="intent" value="propose"/><input type="hidden" name="key" value={key}/><label htmlFor="interview-zone">Named timezone</label><input id="interview-zone" name="timezone" defaultValue="UTC" placeholder="Asia/Kolkata" required maxLength={80}/><label htmlFor="interview-start">Start (in the selected timezone)</label><input id="interview-start" name="start" type="datetime-local" required/><label htmlFor="interview-end">End (in the selected timezone)</label><input id="interview-end" name="end" type="datetime-local" required/><label htmlFor="interview-message">Context (optional)</label><textarea id="interview-message" name="message" maxLength={500} rows={4} placeholder="What would you like to discuss?"/><button className="ButtonTrigger" disabled={busy}>Send proposal</button></Form></>}</section></div></>}</main>
}

export const headers=()=>({"Cache-Control":"private, no-store"});
