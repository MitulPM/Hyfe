import {Form,Link,useLoaderData,useActionData,useNavigation,type LoaderFunctionArgs,type ActionFunctionArgs} from "react-router";
import {z} from "zod";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {createClient} from "../server/db/supabase/server";
import {useEffect,useState} from "react";
import {useProgressiveOverlay} from "../components/ui/progressive-overlay";
import {PageContainer,PageHeader,Section,RecordList,Stack} from "../components/patterns";
import {Field,FormActions} from "../components/ui/field";
import {Input} from "../components/ui/input";
import {Button} from "../components/ui/button";
import {EmptyState,InlineError,Status} from "../components/ui/feedback";
import {Sheet,SheetTrigger,SheetContent,SheetClose} from "../components/ui/overlay";
import "../styles-carbon-recruitment.css";
import {useRelationshipAvailability} from "../components/relationship-context";
import {recruitingEnabled} from "../server/queries/stage-b-recruitment";
import {mutationError,requestIsSameSite,safeId} from "../domain/stage-b-recruitment";
const id=z.string().uuid();
const item=z.object({id,event_title:z.string(),submission_id:id,submission_version:z.number(),public_label:z.string(),state:z.enum(["pending","published","declined","withdrawn"]),version:z.number(),current:z.boolean(),published_at:z.string().nullable(),reason:z.string().nullable()});
const source=z.object({event_id:id,event_title:z.string(),submission_id:id,submission_version:z.number(),private_title:z.string(),outcome_id:id});
const projection=z.object({records:z.array(item),eligible:z.array(source)});
export async function loader({request}:LoaderFunctionArgs){
 await requireWorkspaceMode(request,"participant");const enabled=await recruitingEnabled(request),focus=safeId(new URL(request.url).searchParams.get("focus"));
 const client=createClient(request);const {data,error}=await client.rpc("my_reviewed_talent_evidence");const parsed=projection.safeParse(data);
 const selected=focus?await client.rpc("my_reviewed_talent_evidence_focus",{p_focus:focus}):null;const focused=selected?item.safeParse(selected.data):null;
 return {enabled,focus,focusMissing:!!focus&&!focused?.success,records:focused?.success?[focused.data]:parsed.success&&!focus?parsed.data.records:[],eligible:parsed.success?parsed.data.eligible:[],error:!!error||!parsed.success,keys:parsed.success?Object.fromEntries(parsed.data.eligible.map(i=>[i.submission_id,crypto.randomUUID()])):{}};
}
export async function action({request}:ActionFunctionArgs){
 await requireWorkspaceMode(request,"participant");if(!requestIsSameSite(request))return {error:"Invalid request."};
 const f=await request.formData(),client=createClient(request);
 if(f.get("intent")==="withdraw"){
  const p=z.object({evidence:id,version:z.coerce.number().int().positive()}).safeParse(Object.fromEntries(f));
  if(!p.success)return {error:"Invalid evidence request."};const {error}=await client.rpc("decide_talent_evidence",{p_evidence:p.data.evidence,p_version:p.data.version,p_action:"withdraw",p_reason:""});return {error:mutationError(error),success:!error?"Evidence withdrawn.":undefined};
 }
 const draft={submission:safeId(f.get("submission")),version:Number(f.get("submission_version")),outcome:safeId(f.get("outcome")),key:safeId(f.get("key")),label:String(f.get("label")??"").slice(0,120)};
 const p=z.object({submission:id,submission_version:z.coerce.number().int().positive(),outcome:id,key:id,label:z.string().trim().min(1).max(120),confirm:z.literal("yes")}).safeParse(Object.fromEntries(f));
 if(f.get("intent")!=="request"||!p.success)return {error:"Enter a public-safe project label and confirm sharing for review.",draft};
 const {error}=await client.rpc("request_my_talent_evidence",{p_submission:p.data.submission,p_submission_version:p.data.submission_version,p_outcome:p.data.outcome,p_key:p.data.key,p_label:p.data.label});
 return {error:mutationError(error),success:!error?"Evidence sent to your event organizer for review.":undefined,...(error?{draft}:{})};
}
const labels={pending:"Awaiting organizer",published:"Organizer reviewed",declined:"Not approved",withdrawn:"Withdrawn"};
function ShareEvidence({source:s,requestKey,busy,error,success,draft}:{source:z.infer<typeof source>;requestKey:string;busy:boolean;error?:string|null;success?:string;draft?:{key:string|null;label:string}}){
 const {fallbackRef,enhanced}=useProgressiveOverlay();
 const [stableKey]=useState(draft?.key??requestKey);
 const [open,setOpen]=useState(!!error),[label,setLabel]=useState(draft?.label??"");
 useEffect(()=>{if(success==="Evidence sent to your event organizer for review.")setOpen(false)},[success]);
 const body= <Form method="post" className="career-form"><input type="hidden" name="intent" value="request"/><input type="hidden" name="submission" value={s.submission_id}/><input type="hidden" name="submission_version" value={s.submission_version}/><input type="hidden" name="outcome" value={s.outcome_id}/><input type="hidden" name="key" value={stableKey}/>{error&&<InlineError title="Evidence not sent" description={error}/>}
 <div className="career-proof-item"><span className="career-quiet">Private source · revision {s.submission_version}</span><strong>{s.private_title}</strong><p className="career-row-meta">{s.event_title}</p></div>
 <Field label="Public-safe project label" id={s.submission_id+"-label"} required help="Do not include private details, links or teammate identities."><Input name="label" autoFocus={!!error&&!enhanced} value={label} onChange={e=>setLabel(e.target.value)} maxLength={120} placeholder="Describe your project in a few words"/></Field>
 {label.trim()&&<div className="career-time"><span className="career-quiet">Preview if organizer approves and you allow discovery</span><strong>{label.trim()}</strong><p>{s.event_title}</p></div>}
 <label className="career-confirm"><input name="confirm" type="checkbox" value="yes" required/><span>I want this label reviewed for recruiter discovery. It contains no private details or teammate identities.</span></label><FormActions><Button disabled={busy}>{busy?"Sending…":"Request review"}</Button>{enhanced&&<SheetClose asChild><Button variant="outline" type="button" disabled={busy}>Cancel</Button></SheetClose>}</FormActions></Form>;
 if(!enhanced)return <details ref={fallbackRef} className="carbon-native-action" open={!!error||undefined}><summary>Share project evidence</summary>{body}</details>;
 return <Sheet open={open} onOpenChange={v=>{if(!busy)setOpen(v)}}><SheetTrigger asChild><Button type="button" disabled={busy}>Share project evidence</Button></SheetTrigger><SheetContent title="Share project evidence" description="Write a short, public-safe label for organizer review. Your private submission text is not copied." showClose={!busy}>{body}</SheetContent></Sheet>;
}
export default function MyTalentEvidence(){
 const d=useLoaderData<typeof loader>(),a=useActionData<typeof action>(),busy=useNavigation().state!=="idle",availability=useRelationshipAvailability().recruiting,success=a&&"success" in a?a.success:undefined;
 return <PageContainer className="career-page"><PageHeader context="Career" title="Your project evidence" description="Choose what recruiters may see from your completed hackathons." actions={<div className="career-actions"><Link to="/app/interviews" className="workspace-secondary">Interview requests</Link><Link to="/app/me" className="workspace-secondary">Privacy settings</Link></div>}/>
 <Stack gap="xl">{a?.error&&<InlineError title="Evidence action unavailable" description={a.error}/>} {success&&<p role="status" className="career-quiet">{success}</p>}{d.focus&&<Link className="hyfe-pattern-back" to="/app/talent-evidence">View all project evidence</Link>}{d.focusMissing&&<EmptyState kind="no-permitted-work" title="Evidence unavailable" description="This evidence is not available in your account."/>}
 {d.error?<InlineError title="Evidence unavailable" description="Refresh to load your evidence history."/>:<>{!d.enabled&&<EmptyState kind={availability==="closed"?"gate-closed":"schema-unavailable"} title={availability==="closed"?"New recruitment is paused":"Recruitment status unavailable"} description={availability==="closed"?"Existing evidence can still be withdrawn.":"New evidence cannot be requested until availability is established."}/>}
 {d.enabled&&!d.focus&&<Section title="Ready to share" description="Your submitted work from a published unjudged event outcome. Only your reviewed label may become discoverable."><RecordList items={d.eligible} getKey={s=>s.submission_id} label="Eligible projects" empty={<EmptyState kind="no-permitted-work" title="No eligible projects yet" description="Return after your organizer publishes outcomes."/>} renderItem={s=>{const draft=a&&"draft" in a&&a.draft?.submission===s.submission_id&&a.draft.version===s.submission_version&&a.draft.outcome===s.outcome_id?a.draft:undefined;const shared=d.records.some(r=>r.submission_id===s.submission_id&&["pending","published"].includes(r.state));return <article className="career-row" data-submission-id={s.submission_id}><div><h3 className="career-row-name">{s.private_title}</h3><p className="career-row-meta">{s.event_title} · Private submission</p></div>{shared?<Status label="Already requested"/>:<ShareEvidence key={s.submission_id+":"+s.submission_version+":"+s.outcome_id} source={s} requestKey={d.keys[s.submission_id]} busy={busy} error={draft?a?.error:undefined} draft={draft} success={success}/>}</article>}}/></Section>}
 <Section title="Shared for review" description="Organizer review does not turn on profile visibility or contact consent. Those are your separate choices."><RecordList items={d.records} getKey={r=>r.id} label="Reviewed evidence history" empty={<EmptyState kind="new" title="No requests yet" description="Your shared labels and review decisions will appear here."/>} renderItem={r=><article className="career-row"><div><h3 className="career-row-name">{r.public_label}</h3><p className="career-row-meta">{r.event_title}</p><Status kind={r.state==="published"&&r.current?"success":!r.current&&r.state!=="withdrawn"?"warning":"neutral"} label={labels[r.state]}/>{!r.current&&r.state!=="withdrawn"&&<p className="career-row-meta">Source changed. Withdraw this evidence before replacement.</p>}{r.reason&&<p className="career-record-copy mt-2">{r.reason}</p>}</div>{["pending","published"].includes(r.state)&&<Form method="post"><input type="hidden" name="intent" value="withdraw"/><input type="hidden" name="evidence" value={r.id}/><input type="hidden" name="version" value={r.version}/><Button variant="outline" disabled={busy} data-carbon-press="off">Withdraw evidence</Button></Form>}</article>}/></Section></>}</Stack></PageContainer>;
}
export const headers=()=>({"Cache-Control":"private, no-store"});
