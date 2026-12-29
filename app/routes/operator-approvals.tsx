import {Form,Link,redirect,useActionData,useLoaderData,useNavigation,type ActionFunctionArgs,type LoaderFunctionArgs} from "react-router";
import {requireAuth,hasRole} from "../server/auth";
import {createClient} from "../server/db/supabase/server";
import {PageContainer,PageHeader,Section} from "../components/patterns";
import {Field,FormActions} from "../components/ui/field";
import {Input,Select,Textarea} from "../components/ui/input";
import {Button} from "../components/ui/button";
import {InlineError,EmptyState,Receipt,Status} from "../components/ui/feedback";
import "../styles-carbon-account.css";
import {z} from "zod";
import {queueFilters,queueHref,relationshipReleaseStatus,requestRoles,requestStates,type ReleaseStatus} from "../domain/operator-review-queue";
import {loadOperatorQueue} from "../server/queries/operator-review-queue";
type ModerationAccount={user_id:string;display_name:string;identity_kind:string;suspended:boolean;version:number;protected_operator:boolean};
const lookupAccount=async(db:ReturnType<typeof createClient>,params:{p_email?:string;p_report?:string})=>{
 const {data,error}=await db.rpc("lookup_moderation_account",params);
 if(error||!Array.isArray(data)||data.length!==1)return {target:null,error:"No unique account found. Check the report or exact email."};
 return {target:data[0] as ModerationAccount,error:null};
};
async function operator(request:Request){const auth=await requireAuth(request);if(!hasRole(auth.profile,"operator"))throw new Response("Not found",{status:404});return auth;}
export async function loader({request}:LoaderFunctionArgs){
 const auth=await operator(request),db=createClient(request),params=new URL(request.url).searchParams,filters=queueFilters(params);
 const report=z.string().uuid().safeParse(params.get("report"));
 const [queue,control,relationships,moderation]=await Promise.all([
  loadOperatorQueue(db,filters),db.from("hyfe_platform_controls").select("event_publishing_enabled,version").maybeSingle(),
  db.from("hyfe_relationship_controls").select("recruiting_enabled,sponsorship_enabled").maybeSingle(),
  report.success?lookupAccount(db,{p_report:report.data}):Promise.resolve({target:null,error:null})]);
 return {moderation,queue,filters,operatorId:auth.user.id,control:control.data,controlError:!!control.error,release:relationshipReleaseStatus(relationships.data,relationships.error)};
}
export async function action({request}:ActionFunctionArgs){
 await operator(request);const form=await request.formData();
 if(form.get("intent")==="lookup"){
 const email=z.email().max(254).safeParse(String(form.get("email")??"").trim());
 if(!email.success)return Response.json({error:"Enter the exact account email."},{status:400});
 return Response.json(await lookupAccount(createClient(request),{p_email:email.data}));
 }
 if(form.get("intent")==="suspension"){
 const v=z.object({user_id:z.string().uuid(),version:z.coerce.number().int().nonnegative(),suspended:z.enum(["true","false"]),reason:z.string().trim().min(1).max(500)}).safeParse(Object.fromEntries(form));
 if(!v.success)return Response.json({error:"Choose an account and enter a reason."},{status:400});
 const {error}=await createClient(request).rpc("set_account_suspension",{p_user:v.data.user_id,p_version:v.data.version,p_suspended:v.data.suspended==="true",p_reason:v.data.reason});
 if(error)return Response.json({error:error.message,target:null},{status:400});
 return Response.json({notice:v.data.suspended==="true"?"Account interactions restricted.":"Account interactions restored.",target:null});
 }
 if(form.get("intent")==="publishing"){
 const v=z.object({version:z.coerce.number().int().positive(),enabled:z.enum(["true","false"]),reason:z.string().trim().min(1).max(500)}).safeParse(Object.fromEntries(form));
 if(!v.success)return Response.json({error:"Enter an explicit publishing decision and reason."},{status:400});
 const {error}=await createClient(request).rpc("set_event_publishing_control",{p_version:v.data.version,p_enabled:v.data.enabled==="true",p_reason:v.data.reason});
 if(error)return Response.json({error:error.message},{status:400});return redirect("/app/settings/approvals");
 }
 const v=z.object({user_id:z.string().uuid(),role:z.enum(["organizer","recruiter","sponsor"]),decision:z.enum(["approved","denied","revoked"]),reason:z.string().trim().min(1).max(500)}).safeParse(Object.fromEntries(form.entries()));
 if(!v.success)return Response.json({error:"Enter an explicit decision and reason."},{status:400});
 const data=v.data;const {data:reviewed,error}=await createClient(request).rpc("review_workspace_access",{p_user:data.user_id,p_role:data.role,p_decision:data.decision,p_reason:data.reason});
 if(error)return Response.json({error:error.message},{status:400});
 if(reviewed!==data.decision)return Response.json({error:"Review outcome could not be confirmed. Refresh and check the recorded state."},{status:409});
 return Response.json({queueNotice:`${data.role[0].toUpperCase()+data.role.slice(1)} access ${data.decision}. Decision recorded.`});
}
const reviewTime=new Intl.DateTimeFormat("en",{dateStyle:"medium",timeStyle:"short",timeZone:"UTC"});
const releaseLabels:Record<ReleaseStatus,string>={open:"Open",closed:"Closed","schema-missing":"Schema not installed",unavailable:"Status unavailable"};

export default function OperatorApprovals(){
 const {queue,filters,operatorId,control,controlError,moderation,release}=useLoaderData<typeof loader>();
 const requests=queue.items,action=useActionData() as {error?:string|null;notice?:string;queueNotice?:string;target?:ModerationAccount|null}|undefined;
 const target=action&&"target" in action?action.target:moderation.target,busy=useNavigation().state!=="idle";
 return <PageContainer className="carbon-account carbon-operator">
  <PageHeader title="Workspace access reviews" context={<Link to="/app/settings" className="workspace-back">Back to settings</Link>} description="Review actual permissions independently of release availability." actions={<Status kind="info" label="Operator only"/>}/>
  <nav className="carbon-account-inline" aria-label="Operator destinations"><a href="#access-requests">Access requests</a><a href="#publication-control">Publication control</a><a href="#account-safety">Account safety</a><Link to="/support#operator-queue">Support queue</Link><Link to="/app/admin/preview">Admin test workspace</Link></nav>
  {action?.error&&<InlineError title="Action not completed" description={action.error}/>}
  <div className="carbon-release-strip" aria-label="Relationship availability">
   {([["Recruitment",release.recruiting],["Sponsorship",release.sponsorship]] as const).map(([label,status])=><div key={label}><span>{label}</span><Status kind={status==="open"?"success":status==="closed"?"neutral":"warning"} label={releaseLabels[status]}/></div>)}
   <p>Read-only release status. Workspace approval does not open these gates.</p>
  </div>
  <Section title="Access requests" id="access-requests" description="Pending requests first, oldest to newest. Your own request requires another operator.">
   {action?.queueNotice&&!busy&&<Receipt receipt={{state:"confirmed",result:action.queueNotice,target:"Workspace access review"}}/>}
   <Form method="get" action="/app/settings/approvals#access-requests" className="carbon-filter-form" key={filters.state+":"+filters.role}>
    <Field label="Request state" id="request-state"><Select name="state" defaultValue={filters.state}>{requestStates.map(state=><option key={state} value={state}>{state==="all"?"All states":state[0].toUpperCase()+state.slice(1)}</option>)}</Select></Field>
    <Field label="Workspace role" id="request-role"><Select name="role" defaultValue={filters.role}>{requestRoles.map(role=><option key={role} value={role}>{role==="all"?"All roles":role[0].toUpperCase()+role.slice(1)}</option>)}</Select></Field>
    <Button type="submit" variant="outline" disabled={busy}>Apply filters</Button>
   </Form>
   {queue.legacy&&<InlineError title="Earlier review schema" description="Filters cover only the 100 most recently returned requests. Older requests and latest audit details may be unavailable." announce={false}/>}
   {queue.error?<InlineError title="Requests unavailable" description="Refresh to retry. No review was changed."/>:!requests.length?<EmptyState kind={filters.cursor&&!queue.legacy?"exhausted":"filtered"} title={filters.cursor&&!queue.legacy?"No more requests":"No matching requests"} description="Return to the first page or adjust filters."/>:<ul className="carbon-review-list">{requests.map(r=><li key={r.user_id+":"+r.requested_role}>
    <div className="carbon-review-summary"><div><h3>{r.display_name}</h3><p>{r.identity_kind} · Requested <time dateTime={r.requested_at}>{reviewTime.format(new Date(r.requested_at))} UTC</time></p></div><span className="capitalize">{r.requested_role}</span><Status kind={r.state==="approved"?"success":r.state==="pending"?"warning":r.state==="revoked"?"danger":"neutral"} label={r.state[0].toUpperCase()+r.state.slice(1)}/></div>
    {r.reviewed_at&&<p className="carbon-account-caption">Reviewed <time dateTime={r.reviewed_at}>{reviewTime.format(new Date(r.reviewed_at))} UTC</time></p>}
    {r.last_decision&&r.last_decided_at&&<details className="carbon-account-disclosure"><summary>Latest recorded decision</summary><p className="carbon-account-caption">{r.last_decision} · <time dateTime={r.last_decided_at}>{reviewTime.format(new Date(r.last_decided_at))} UTC</time></p><p className="carbon-message-body">{r.last_reason}</p></details>}
    {r.user_id===operatorId?<p className="carbon-account-caption">Your own request requires another operator.</p>:(r.state==="pending"||r.state==="approved")&&<details className="carbon-account-disclosure"><summary>{r.state==="pending"?"Review request":"Review existing access"}</summary>
     <Form method="post" className="carbon-account-form"><input type="hidden" name="user_id" value={r.user_id}/><input type="hidden" name="role" value={r.requested_role}/>
      <Field label="Decision reason" id={"reason-"+r.user_id+"-"+r.requested_role} required><Textarea name="reason" maxLength={500} rows={3}/></Field>
      <FormActions>{r.state==="pending"?<><Button type="submit" name="decision" value="approved" disabled={busy}>Approve access</Button><Button type="submit" variant="outline" name="decision" value="denied" disabled={busy}>Deny access</Button></>:<Button type="submit" variant="destructive" name="decision" value="revoked" disabled={busy}>Revoke access</Button>}</FormActions>
     </Form></details>}
   </li>)}</ul>}
   {!queue.legacy&&(filters.cursor||queue.next)&&<nav className="workspace-pager" aria-label="Access request pages">{filters.cursor?<Link className="workspace-secondary" to={queueHref(filters)}>First page</Link>:<span/>}{queue.next?<Link className="workspace-secondary" to={queueHref(filters,queue.next)}>Next page</Link>:<span/>}</nav>}
  </Section>
  <Section title="Account safety" id="account-safety" description="Find an exact account before restricting new interactions. Existing history, support and privacy withdrawal remain available.">
   {action?.notice&&!busy&&<Receipt receipt={{state:"confirmed",result:action.notice,target:"Selected account interactions"}}/>}
   {moderation.error&&!action&&<InlineError title="Account unavailable" description={moderation.error}/>}
   <Form method="post" className="carbon-filter-form"><input type="hidden" name="intent" value="lookup"/><Field label="Exact account email" id="moderation-email" required><Input type="email" name="email" autoComplete="off" maxLength={254}/></Field><Button type="submit" variant="outline" disabled={busy}>Find account</Button></Form>
   {target&&<div className="carbon-safety-target" key={target.user_id+":"+target.version}><div><h3>{target.display_name}</h3><p>{target.identity_kind}</p><Status kind={target.suspended?"warning":"neutral"} label={target.suspended?"Interactions restricted":"Interactions available"}/></div>{target.protected_operator?<p className="carbon-account-caption">Operator accounts cannot be restricted here.</p>:<Form method="post" className="carbon-account-form"><input type="hidden" name="intent" value="suspension"/><input type="hidden" name="user_id" value={target.user_id}/><input type="hidden" name="version" value={target.version}/><input type="hidden" name="suspended" value={String(!target.suspended)}/><Field label="Reason for decision" id="safety-reason" required><Textarea name="reason" maxLength={500}/></Field><FormActions><Button type="submit" variant={target.suspended?"outline":"destructive"} disabled={busy}>{target.suspended?"Restore account interactions":"Restrict account interactions"}</Button></FormActions></Form>}</div>}
  </Section>
  <Section title="Event publication control" id="publication-control" description="Incident containment only. Pausing blocks new publications, not existing events, drafts or evidence.">
   {controlError||!control?<InlineError title="Publication control unavailable"/>:<><Status kind={control.event_publishing_enabled?"success":"warning"} label={control.event_publishing_enabled?"New event publication enabled":"New event publication paused"}/><details className="carbon-account-disclosure"><summary>{control.event_publishing_enabled?"Pause new publications":"Resume new publications"}</summary><Form method="post" className="carbon-account-form"><input type="hidden" name="intent" value="publishing"/><input type="hidden" name="version" value={control.version}/><input type="hidden" name="enabled" value={String(!control.event_publishing_enabled)}/><Field label="Incident reason" id="publishing-reason" required><Textarea name="reason" maxLength={500}/></Field><FormActions><Button type="submit" variant={control.event_publishing_enabled?"destructive":"outline"} disabled={busy}>{control.event_publishing_enabled?"Confirm pause":"Confirm resume"}</Button></FormActions></Form></details></>}
  </Section>
 </PageContainer>
}
export const headers=()=>({"Cache-Control":"private, no-store"});
