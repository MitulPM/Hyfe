import {Form,Link,useLoaderData,useActionData,useNavigation,type LoaderFunctionArgs,type ActionFunctionArgs} from "react-router";
import {z} from "zod";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {createClient} from "../server/db/supabase/server";
import {PageContainer,PageHeader,ContextNav,RecordList,Stack} from "../components/patterns";
import {Field,FormActions} from "../components/ui/field";
import {Textarea} from "../components/ui/input";
import {Button} from "../components/ui/button";
import {EmptyState,InlineError,Status} from "../components/ui/feedback";
import "../styles-carbon-recruitment.css";
import {useRelationshipAvailability} from "../components/relationship-context";
import {recruitingEnabled} from "../server/queries/stage-b-recruitment";
import {mutationError,requestIsSameSite,safeId} from "../domain/stage-b-recruitment";
const id=z.string().uuid();
const page=z.object({items:z.array(z.object({id,candidate_name:z.string(),event_title:z.string(),public_label:z.string(),submission_version:z.number(),state:z.enum(["pending","published","declined","withdrawn"]),version:z.number(),current:z.boolean(),published_at:z.string().nullable(),reason:z.string().nullable()})),next_after:id.nullable()});
export async function loader({request,params}:LoaderFunctionArgs){
 await requireWorkspaceMode(request,"organizer");const event=safeId(params.eventId);if(!event)throw new Response("Event unavailable",{status:404});const enabled=await recruitingEnabled(request),url=new URL(request.url),pending=url.searchParams.get("view")==="pending";if(!enabled)return {event,enabled,pending,items:[],next_after:null,error:false};
 const {data,error}=await createClient(request).rpc("list_event_talent_evidence_queue",{p_event:event,p_after:safeId(url.searchParams.get("after")),p_limit:25,p_pending:pending});const parsed=page.safeParse(data);
 return {event,enabled,pending,items:parsed.success?parsed.data.items:[],next_after:parsed.success?parsed.data.next_after:null,error:!!error||!parsed.success};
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
 const d=useLoaderData<typeof loader>(),a=useActionData<typeof action>(),busy=useNavigation().state!=="idle",availability=useRelationshipAvailability().recruiting;
 return <PageContainer className="career-page"><PageHeader context="Event outcomes" title="Project evidence review" description="Review participant-authored labels against your published event outcome. Approval is not skill or employment verification." actions={<Link className="workspace-secondary" to={"/organize/events/"+d.event+"/outcomes"}>← Event outcomes</Link>}/>
 <Stack gap="lg">{a?.error&&<InlineError title="Review unavailable" description={a.error}/>} {a?.success&&<p role="status" className="career-quiet">{a.success}</p>}{d.enabled&&<ContextNav label="Evidence review filters" active={d.pending?"pending":"all"} items={[{id:"pending",label:"Needs review",to:"?view=pending"},{id:"all",label:"All records",to:"?"}]}/>}
 {!d.enabled?<EmptyState kind={availability==="closed"?"gate-closed":"schema-unavailable"} title={availability==="closed"?"Recruitment is paused":"Recruitment status unavailable"} description="No new evidence may be approved."/>:d.error?<InlineError title="Review unavailable" description="Only the approved owner can review evidence for their event."/>:<RecordList items={d.items} getKey={r=>r.id} label="Evidence requests" pending={busy} empty={<EmptyState kind={d.pending?"filtered":"new"} title="Nothing to review" description="Participants can request to share a safe label after you publish unjudged outcomes."/>} renderItem={r=><article className="career-detail"><div className="career-row"><div><h2 className="career-row-name">{r.public_label}</h2><p className="career-row-meta">{r.candidate_name} · {r.event_title}</p></div><Status kind={r.state==="published"&&r.current?"success":!r.current?"warning":"neutral"} label={labels[r.state]}/></div>
 <p className="career-quiet">Submission revision {r.submission_version}. {r.current?"Review only the proposed label; private submission and contact details stay private.":"The source changed and can no longer be approved."}</p>{r.reason&&<p className="career-record-copy">{r.reason}</p>}
 {r.state==="pending"&&<details className="career-disclosure"><summary>Review decision</summary><Form method="post" className="career-form"><input type="hidden" name="evidence" value={r.id}/><input type="hidden" name="version" value={r.version}/><Field label="Review note (visible to participant)" id={r.id+"-note"} required><Textarea name="reason" rows={3} maxLength={500}/></Field><label className="career-confirm"><input name="confirm" value="yes" type="checkbox" required/><span>I reviewed the label for accuracy and public safety.</span></label><FormActions>{r.current&&<Button name="intent" value="publish" disabled={busy}>Approve evidence</Button>}<Button variant="outline" name="intent" value="decline" disabled={busy}>Decline</Button></FormActions></Form></details>}</article>}/>}
 {d.next_after&&<Link to={"?"+new URLSearchParams({after:d.next_after,...(d.pending?{view:"pending"}:{})})} className="workspace-secondary">Next review requests</Link>}</Stack></PageContainer>;
}
export const headers=()=>({"Cache-Control":"private, no-store"});
