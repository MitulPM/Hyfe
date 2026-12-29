import {Form,Link,useLoaderData,useActionData,useNavigation,type LoaderFunctionArgs,type ActionFunctionArgs} from "react-router";
import {z} from "zod";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {createClient} from "../server/db/supabase/server";
import {Heading,Notice} from "../components/workspace-ui";
import {recruitingEnabled} from "../server/queries/stage-b-recruitment";
import {mutationError,requestIsSameSite} from "../domain/stage-b-recruitment";
const id=z.string().uuid();
const item=z.object({id,event_title:z.string(),submission_id:id,submission_version:z.number(),public_label:z.string(),state:z.enum(["pending","published","declined","withdrawn"]),version:z.number(),current:z.boolean(),published_at:z.string().nullable(),reason:z.string().nullable()});
const source=z.object({event_id:id,event_title:z.string(),submission_id:id,submission_version:z.number(),private_title:z.string(),outcome_id:id});
const projection=z.object({records:z.array(item),eligible:z.array(source)});
export async function loader({request}:LoaderFunctionArgs){
 await requireWorkspaceMode(request,"participant");const enabled=await recruitingEnabled(request);
 const {data,error}=await createClient(request).rpc("my_reviewed_talent_evidence");const parsed=projection.safeParse(data);
 return {enabled,records:parsed.success?parsed.data.records:[],eligible:parsed.success?parsed.data.eligible:[],error:!!error||!parsed.success,keys:parsed.success?Object.fromEntries(parsed.data.eligible.map(i=>[i.submission_id,crypto.randomUUID()])):{}};
}
export async function action({request}:ActionFunctionArgs){
 await requireWorkspaceMode(request,"participant");if(!requestIsSameSite(request))return {error:"Invalid request."};
 const f=await request.formData(),client=createClient(request);
 if(f.get("intent")==="withdraw"){
  const p=z.object({evidence:id,version:z.coerce.number().int().positive()}).safeParse(Object.fromEntries(f));
  if(!p.success)return {error:"Invalid evidence request."};const {error}=await client.rpc("decide_talent_evidence",{p_evidence:p.data.evidence,p_version:p.data.version,p_action:"withdraw",p_reason:""});return {error:mutationError(error),success:!error?"Evidence withdrawn.":undefined};
 }
 const p=z.object({submission:id,submission_version:z.coerce.number().int().positive(),outcome:id,key:id,label:z.string().trim().min(1).max(120),confirm:z.literal("yes")}).safeParse(Object.fromEntries(f));
 if(f.get("intent")!=="request"||!p.success)return {error:"Enter a public-safe project label and confirm sharing for review."};
 const {error}=await client.rpc("request_my_talent_evidence",{p_submission:p.data.submission,p_submission_version:p.data.submission_version,p_outcome:p.data.outcome,p_key:p.data.key,p_label:p.data.label});
 return {error:mutationError(error),success:!error?"Evidence sent to your event organizer for review.":undefined};
}
const labels={pending:"Awaiting organizer",published:"Organizer reviewed",declined:"Not approved",withdrawn:"Withdrawn"};
export default function MyTalentEvidence(){
 const d=useLoaderData<typeof loader>(),a=useActionData<typeof action>(),busy=useNavigation().state!=="idle";
 return <main className="dashboard space-y-6"><Heading kicker="Career" title="Your project evidence" description="Share a public-safe project label from a completed hackathon with approved recruiters. You decide what to share." action={<Link to="/app/interviews" className="workspace-secondary">Interview requests</Link>}/>{a?.error&&<p role="alert" className="settings-error">{a.error}</p>}{a?.success&&<p role="status">{a.success}</p>}{d.error?<Notice title="Evidence unavailable" description="Refresh to load your evidence history."/>:<>{!d.enabled&&<Notice title="New recruitment is paused" description="Existing evidence can still be withdrawn."/>}<section className="dash-panel"><h2>Reviewed evidence</h2><p className="settings-caption">Organizer approval does not turn on profile visibility or contact consent. Those are your separate choices.</p><Link to="/app/me" className="workspace-secondary mb-3">Privacy settings</Link>{!d.records.length?<p>No requests yet.</p>:d.records.map(r=><article key={r.id} className="border-t border-border py-4 space-y-2"><div className="flex flex-wrap justify-between gap-2"><b className="break-words">{r.public_label}</b><span>{labels[r.state]}{!r.current&&r.state!=="withdrawn"?" · Source changed":""}</span></div><p>{r.event_title}</p>{r.reason&&<p className="settings-caption break-words">{r.reason}</p>}{["pending","published"].includes(r.state)&&<Form method="post"><input type="hidden" name="intent" value="withdraw"/><input type="hidden" name="evidence" value={r.id}/><input type="hidden" name="version" value={r.version}/><button className="workspace-secondary" disabled={busy}>Withdraw evidence</button></Form>}</article>)}</section>{d.enabled&&<section className="dash-panel"><h2>Share from completed hackathons</h2><p className="settings-caption">Only your submitted work from a published unjudged event outcome is eligible here. The project label is reviewed against that event and revision; private project details and teammate identities are never shared.</p>{!d.eligible.length?<p>No eligible projects yet. After your organizer publishes outcomes, return here.</p>:d.eligible.map(s=>{const open=d.records.some(r=>r.submission_id===s.submission_id&&["pending","published"].includes(r.state));return <article key={s.submission_id} className="border-t border-border py-4"><h3 className="break-words">{s.private_title}</h3><p className="settings-caption">{s.event_title} · Your private submission</p>{open?<p>Already shared for review. Withdraw the existing request before changing the label.</p>:<Form method="post" className="settings-form"><input type="hidden" name="intent" value="request"/><input type="hidden" name="submission" value={s.submission_id}/><input type="hidden" name="submission_version" value={s.submission_version}/><input type="hidden" name="outcome" value={s.outcome_id}/><input type="hidden" name="key" value={d.keys[s.submission_id]}/><label htmlFor={s.submission_id+"-label"}>Public-safe project label</label><input id={s.submission_id+"-label"} name="label" required maxLength={120} placeholder="Describe your project in a few words"/><label className="flex gap-2 items-start"><input name="confirm" type="checkbox" value="yes" required/> I want this label reviewed for recruiter discovery. It contains no private details or teammate identities.</label><button className="ButtonTrigger" disabled={busy}>Request review</button></Form>}</article>})}</section>}</>}</main>;
}
export const headers=()=>({"Cache-Control":"private, no-store"});
