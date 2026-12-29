import {Form,Link,redirect,useActionData,useLoaderData,useNavigation,useSearchParams,type LoaderFunctionArgs,type ActionFunctionArgs} from "react-router";
import {useState} from "react";
import {useProgressiveOverlay} from "../components/ui/progressive-overlay";
import {z} from "zod";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {createClient} from "../server/db/supabase/server";
import {PageContainer,PageHeader,Section,Grid,Stack} from "../components/patterns";
import {Button} from "../components/ui/button";
import {Field,FormActions} from "../components/ui/field";
import {Input,Textarea} from "../components/ui/input";
import {Sheet,SheetTrigger,SheetContent,SheetClose} from "../components/ui/overlay";
import {EmptyState,InlineError,Status} from "../components/ui/feedback";
import "../styles-carbon-recruitment.css";
import {loadTalent} from "../server/queries/stage-b-recruitment";
import {safeId,safeQuery,mutationError,requestIsSameSite} from "../domain/stage-b-recruitment";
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
 const draft={key:safeId(f.get("key"))??undefined,start:String(f.get("start")??"").slice(0,40),end:String(f.get("end")??"").slice(0,40),timezone:String(f.get("timezone")??"UTC").slice(0,80),message:String(f.get("message")??"").slice(0,500)};
 const fail=(error:string)=>({error,proposal:draft});
 const p=z.object({key:z.string().uuid(),start:z.string(),end:z.string(),timezone:z.string().trim().min(1).max(80),message:z.string().trim().max(500)}).safeParse({key:f.get("key"),start:f.get("start"),end:f.get("end"),timezone:f.get("timezone"),message:f.get("message")??""});
 if(intent!=="propose"||!p.success)return fail("Enter valid proposal details.");
 const start=eventLocalToInstant(p.data.start,p.data.timezone),end=eventLocalToInstant(p.data.end,p.data.timezone);
 if(!start.ok)return fail(start.error);if(!end.ok)return fail(end.error);
 if(Date.parse(end.iso)<=Date.parse(start.iso))return fail("The interview must end after it starts.");
 const {data,error}=await client.rpc("propose_my_interview",{p_candidate:candidate,p_key:p.data.key,p_start:start.iso,p_end:end.iso,p_timezone:p.data.timezone,p_message:p.data.message});
 if(error||!safeId(data))return fail(mutationError(error)??"Could not send proposal.");
 throw redirect("/recruit/pipeline?focus="+data);
}
function ProposalSheet({requestKey,error,busy,name,draft}:{requestKey:string;error?:string|null;busy:boolean;name:string;draft?:{key?:string;start:string;end:string;timezone:string;message:string}}){
 const {fallbackRef,enhanced}=useProgressiveOverlay();
 const [stableKey]=useState(draft?.key??requestKey);
 const [open,setOpen]=useState(!!error),[zone,setZone]=useState(draft?.timezone??"UTC"),[start,setStart]=useState(draft?.start??""),[end,setEnd]=useState(draft?.end??""),[message,setMessage]=useState(draft?.message??"");
 const from=eventLocalToInstant(start,zone),to=eventLocalToInstant(end,zone);
 const valid=from.ok&&to.ok&&Date.parse(to.iso)>Date.parse(from.iso);
 const body= <Form method="post" className="career-form"><input type="hidden" name="intent" value="propose"/><input type="hidden" name="key" value={stableKey}/>
 {error&&<InlineError title="Proposal not sent" description={error}/>}
 <Field label="Named timezone" id="interview-zone" help="Use a named timezone such as Asia/Kolkata or UTC." required><Input name="timezone" autoFocus={!!error&&!enhanced} value={zone} onChange={e=>setZone(e.target.value)} maxLength={80} placeholder="Asia/Kolkata"/></Field>
 <Grid columns="equal" gap="sm"><Field label="Start (in the selected timezone)" id="interview-start" required><Input name="start" type="datetime-local" value={start} onChange={e=>setStart(e.target.value)}/></Field><Field label="End (in the selected timezone)" id="interview-end" required><Input name="end" type="datetime-local" value={end} onChange={e=>setEnd(e.target.value)}/></Field></Grid>
 {valid&&from.ok&&to.ok?<div className="career-time"><strong>{eventTimeLabel(from.iso,zone)} – {eventTimeLabel(to.iso,zone)}</strong><p>{zone} · UTC: {eventTimeLabel(from.iso,"UTC")} – {eventTimeLabel(to.iso,"UTC")}</p></div>:start&&end?<p className="career-quiet">Check the date, timezone and interval before sending.</p>:null}
 <Field label="Context (optional)" id="interview-message"><Textarea name="message" value={message} onChange={e=>setMessage(e.target.value)} rows={4} maxLength={500} placeholder="What would you like to discuss?"/></Field>
 <p className="career-quiet">Calendar availability outside Hyfe is not checked.</p><FormActions><Button disabled={busy||(enhanced&&!valid)} type="submit">{busy?"Sending…":"Send proposal"}</Button>{enhanced&&<SheetClose asChild><Button variant="outline" type="button" disabled={busy}>Cancel</Button></SheetClose>}</FormActions></Form>;
 if(!enhanced)return <details ref={fallbackRef} className="carbon-native-action" open={!!error||undefined}><summary>Propose interview</summary>{body}</details>;
 return <Sheet open={open} onOpenChange={v=>{if(!busy)setOpen(v)}}><SheetTrigger asChild><Button type="button" disabled={busy}>Propose interview</Button></SheetTrigger><SheetContent title="Propose an interview" description={`Send a time to ${name}. They must accept the exact interval before it is confirmed.`} showClose={!busy}>{body}</SheetContent></Sheet>;
}
export default function CandidateProfile(){
 const data=useLoaderData<typeof loader>(),a=useActionData<typeof action>(),busy=useNavigation().state!=="idle",[params]=useSearchParams(),t=data.items[0];
 const backParams=new URLSearchParams();const q=safeQuery(params.get("q")),event=safeId(params.get("event"));if(q)backParams.set("q",q);if(event)backParams.set("event",event);if(params.get("saved")==="1")backParams.set("saved","1");
 const back="/recruit/talent"+(backParams.size?"?"+backParams:"");
 return <PageContainer className="career-page"><Link to={back} className="hyfe-pattern-back">← Back to talent</Link>{!t?<EmptyState kind={!data.enabled?"gate-closed":"no-permitted-work"} title="Profile unavailable" description="This profile may be private or no longer eligible for discovery."/>:<Stack gap="xl"><PageHeader context="Talent" title={t.display_name} description={t.headline||undefined} actions={<div className="career-actions"><Form method="post"><Button variant="outline" name="intent" value={t.shortlisted?"remove":"save"} disabled={busy}>{t.shortlisted?"Remove from shortlist":"Shortlist"}</Button></Form>{t.contact_allowed&&<ProposalSheet key={t.id} requestKey={data.key} error={a&&"proposal" in a?a.error:undefined} draft={a&&"proposal" in a?a.proposal:undefined} busy={busy} name={t.display_name}/>}</div>}/>
 {a?.error&&<InlineError title="Action unavailable" description={a.error}/>}
 <Grid columns="attention" gap="xl"><Section title="Project evidence" description="Published or organizer-reviewed work. Aggregate event outcomes do not establish rank or a public project listing."><div>{t.projects.map((p,i)=><article className="career-proof-item" key={p.event_id+"-"+i}><h3>{p.project_title}</h3><span className="career-row-name">{p.event_title}</span><span className="career-quiet">Published {eventTimeLabel(p.published_at,"UTC",false)}</span><Link className="hyfe-pattern-textlink" to={"/events/"+encodeURIComponent(p.event_slug)+"/results"}>Event outcomes ↗</Link></article>)}</div></Section><Stack gap="lg"><Section title="Contact"><Status label={t.contact_allowed?"Open to interview requests":"Discovery only"}/><p className="career-quiet">{t.contact_allowed?"They choose whether to accept any proposed interview time.":"They allow discovery but have not opted in to interview requests."}</p></Section><Section title="Self-reported skills"><p className="career-skills">{t.skills.length?t.skills.join(" · "):"No skills shared."}</p></Section></Stack></Grid></Stack>}</PageContainer>;
}
export const headers=()=>({"Cache-Control":"private, no-store"});
