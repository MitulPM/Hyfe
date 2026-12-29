import {Form,Link,useLoaderData,useActionData,useNavigation,type LoaderFunctionArgs,type ActionFunctionArgs} from "react-router";
import {z} from "zod";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {createClient} from "../server/db/supabase/server";
import {Heading,Notice} from "../components/workspace-ui";
import {recruitingEnabled} from "../server/queries/stage-b-recruitment";
import {mutationError,requestIsSameSite,safeId} from "../domain/stage-b-recruitment";
const id=z.string().uuid();
const page=z.object({items:z.array(z.object({id,candidate_name:z.string(),event_title:z.string(),public_label:z.string(),submission_version:z.number(),state:z.enum(["pending","published","declined","withdrawn"]),version:z.number(),current:z.boolean(),published_at:z.string().nullable(),reason:z.string().nullable()})),next_after:id.nullable()});
export async function loader({request,params}:LoaderFunctionArgs){
 await requireWorkspaceMode(request,"organizer");const event=safeId(params.eventId);if(!event)throw new Response("Event unavailable",{status:404});const enabled=await recruitingEnabled(request);if(!enabled)return {event,enabled,items:[],next_after:null,error:false};
 const {data,error}=await createClient(request).rpc("list_event_talent_evidence",{p_event:event,p_after:safeId(new URL(request.url).searchParams.get("after")),p_limit:25});const parsed=page.safeParse(data);
 return {event,enabled,items:parsed.success?parsed.data.items:[],next_after:parsed.success?parsed.data.next_after:null,error:!!error||!parsed.success};
}
export async function action({request}:ActionFunctionArgs){
 await requireWorkspaceMode(request,"organizer");if(!requestIsSameSite(request))return {error:"Invalid request."};
 const f=await request.formData(),p=z.object({evidence:id,version:z.coerce.number().int().positive(),intent:z.enum(["publish","decline"]),reason:z.string().trim().min(1).max(500),confirm:z.literal("yes")}).safeParse(Object.fromEntries(f));
 if(!p.success)return {error:"Enter a review note and confirm your decision."};
 const {error}=await createClient(request).rpc("decide_talent_evidence",{p_evidence:p.data.evidence,p_version:p.data.version,p_action:p.data.intent,p_reason:p.data.reason});
 return {error:mutationError(error),success:!error?"Review recorded.":undefined};
}
const labels={pending:"Needs review",published:"Approved",declined:"Declined",withdrawn:"Withdrawn"};
export default function ReviewTalentEvidence(){
 const d=useLoaderData<typeof loader>(),a=useActionData<typeof action>(),busy=useNavigation().state!=="idle";
 return <main className="dashboard space-y-6"><Heading kicker="Event outcomes" title="Project evidence review" description="Verify participant-authored public-safe labels against your published event outcome. Approval does not certify skills, rank or employment." action={<Link className="workspace-secondary" to={"/organize/events/"+d.event+"/outcomes"}>← Event outcomes</Link>}/>{a?.error&&<p role="alert" className="settings-error">{a.error}</p>}{a?.success&&<p role="status">{a.success}</p>}{!d.enabled?<Notice title="Recruitment is paused" description="No new evidence may be approved."/>:d.error?<Notice title="Review unavailable" description="Only the approved owner can review evidence for their event."/>:!d.items.length?<Notice title="Nothing to review" description="Participants can request to share a safe label after you publish the unjudged event outcomes."/>:<div className="space-y-4">{d.items.map(r=><article key={r.id} className="dash-panel space-y-3"><div className="flex flex-wrap justify-between gap-2"><h2 className="break-words">{r.public_label}</h2><span>{labels[r.state]}{!r.current?" · Source changed":""}</span></div><p>{r.candidate_name} · {r.event_title}</p><p className="settings-caption">Submission revision {r.submission_version}. Share only this label, never the private submission or contact details.</p>{r.reason&&<p>{r.reason}</p>}{r.state==="pending"&&<Form method="post" className="settings-form"><input type="hidden" name="evidence" value={r.id}/><input type="hidden" name="version" value={r.version}/><label htmlFor={r.id+"-note"}>Review note (visible to participant)</label><textarea id={r.id+"-note"} name="reason" required maxLength={500} rows={3}/><label className="flex items-start gap-2"><input name="confirm" value="yes" type="checkbox" required/> I reviewed the label for accuracy and public safety.</label><div className="flex flex-wrap gap-2">{r.current&&<button name="intent" value="publish" className="ButtonTrigger" disabled={busy}>Approve evidence</button>}<button name="intent" value="decline" className="workspace-secondary" disabled={busy}>Decline</button></div></Form>}</article>)}</div>}{d.next_after&&<Link to={"?after="+d.next_after} className="workspace-secondary">Next review requests</Link>}</main>;
}
export const headers=()=>({"Cache-Control":"private, no-store"});
