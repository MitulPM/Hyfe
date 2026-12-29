import {Form,Link,redirect,useActionData,useLoaderData,useNavigation,type ActionFunctionArgs,type LoaderFunctionArgs} from "react-router";
import {requireAuth,hasRole} from "../server/auth";
import {createClient} from "../server/db/supabase/server";
import {Heading,Notice} from "../components/workspace-ui";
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
export default function OperatorApprovals(){const {queue,filters,operatorId,control,controlError,moderation,release}=useLoaderData<typeof loader>();const requests=queue.items;const action=useActionData() as {error?:string|null;notice?:string;queueNotice?:string;target?:ModerationAccount|null}|undefined;const target=action&&"target" in action?action.target:moderation.target;const busy=useNavigation().state!=="idle";return <section className="dashboard"><Link to="/app/settings" className="workspace-back">Back to settings</Link><div className="flex flex-wrap gap-2 mb-4"><Link className="workspace-secondary" to="/app/admin/preview">Admin test workspace</Link><Link className="workspace-secondary" to="/support#operator-queue">Support queue</Link></div><Heading title="Workspace access reviews" description="Privileged operator-only review. Approval grants actual role permissions; never approve your own account."/>
 {action?.error&&<p role="alert" className="settings-error">{action.error}</p>}
 <section className="dash-panel mb-6"><h2>Event publication control</h2><p className="settings-caption">Use for incident containment. Pausing prevents new publications; existing events, drafts and evidence remain intact.</p>{controlError||!control?<p role="alert">Publication control unavailable.</p>:<><p className="feature-caption">{control.event_publishing_enabled?"New event publication enabled":"New event publication paused"}</p><details><summary>{control.event_publishing_enabled?"Pause new publications":"Resume new publications"}</summary><Form method="post" className="settings-form"><input type="hidden" name="intent" value="publishing"/><input type="hidden" name="version" value={control.version}/><input type="hidden" name="enabled" value={String(!control.event_publishing_enabled)}/><label htmlFor="publishing-reason">Incident reason</label><textarea id="publishing-reason" name="reason" required maxLength={500}/><button className="ButtonTrigger" disabled={busy}>{control.event_publishing_enabled?"Confirm pause":"Confirm resume"}</button></Form></details></>}</section>
 <section className="dash-panel mb-6"><h2>Relationship availability</h2><p className="settings-caption">Read-only database release status, independent of individual workspace approvals. A closed or unverified capability blocks new product relationships. The Admin test workspace remains synthetic.</p><dl className="grid gap-3 sm:grid-cols-2 mt-4">{([["Recruitment",release.recruiting],["Sponsorship",release.sponsorship]] as const).map(([label,status])=><div key={label} className="border border-border rounded-lg p-3"><dt className="settings-caption">{label}</dt><dd className="font-semibold mt-1">{releaseLabels[status]}</dd></div>)}</dl></section>
 <section className="dash-panel mb-6"><h2>Account safety</h2><p className="settings-caption">Review an exact account before restricting new interactions. Existing evidence, support and privacy withdrawal stay available.</p>
 {action?.notice&&<p role="status" className="feature-caption">{action.notice}</p>}
 {moderation.error&&!action&&<p role="alert">{moderation.error}</p>}
 <Form method="post" className="settings-form"><input type="hidden" name="intent" value="lookup"/><label htmlFor="moderation-email">Exact account email</label><input type="email" id="moderation-email" name="email" required autoComplete="off" maxLength={254}/><button className="workspace-secondary" disabled={busy}>Find account</button></Form>
 {target&&<div className="border-t border-border pt-4 mt-4" key={target.user_id+":"+target.version}><p className="feature-caption">{target.identity_kind} · {target.suspended?"Interactions restricted":"Interactions available"}</p><h3 className="text-lg font-semibold">{target.display_name}</h3>{target.protected_operator?<p className="settings-caption">Operator accounts cannot be restricted here.</p>:<Form method="post" className="settings-form"><input type="hidden" name="intent" value="suspension"/><input type="hidden" name="user_id" value={target.user_id}/><input type="hidden" name="version" value={target.version}/><input type="hidden" name="suspended" value={String(!target.suspended)}/><label htmlFor="safety-reason">Reason for decision</label><textarea id="safety-reason" name="reason" required maxLength={500}/><button className="workspace-secondary" disabled={busy}>{target.suspended?"Restore account interactions":"Restrict account interactions"}</button></Form>}</div>}
 </section>
 <h2 id="access-requests" className="text-lg font-semibold mb-3 scroll-mt-4">Access requests</h2>
 {action?.queueNotice&&<p role="status" className="feature-caption mb-3">{action.queueNotice}</p>}
 <p className="settings-caption mb-3">Pending requests come first, oldest to newest. Filter by state or role. Requests can move between pages as reviews are recorded.</p>
 <Form method="get" action="/app/settings/approvals#access-requests" className="settings-form dash-panel mb-4" key={filters.state+":"+filters.role}>
  <div className="grid gap-3 sm:grid-cols-2"><div><label htmlFor="request-state">Request state</label><select id="request-state" name="state" defaultValue={filters.state}>{requestStates.map(state=><option key={state} value={state}>{state==="all"?"All states":state[0].toUpperCase()+state.slice(1)}</option>)}</select></div><div><label htmlFor="request-role">Workspace role</label><select id="request-role" name="role" defaultValue={filters.role}>{requestRoles.map(role=><option key={role} value={role}>{role==="all"?"All roles":role[0].toUpperCase()+role.slice(1)}</option>)}</select></div></div>
  <button type="submit" className="workspace-secondary" disabled={busy}>Apply filters</button>
 </Form>
 {queue.legacy&&<p role="status" className="settings-caption mb-4">This database has the earlier review schema. Filters cover only its most recently returned 100 requests; older requests and latest audit details may not be available until the reviewed migration is installed.</p>}
 {queue.error?<Notice title="Requests unavailable" description="Refresh to retry. No grant or review was changed."/>:!requests.length?<Notice title={filters.cursor&&!queue.legacy?"No more requests":"No matching requests"} description={filters.cursor&&!queue.legacy?"Return to the first page or adjust filters.":"Change filters or check for new workspace requests."}/>:requests.map(r=><section className="dash-panel mb-4" key={r.user_id+":"+r.requested_role}>
  <p className="feature-caption">{r.state} · {r.requested_role}</p><h2 className="break-words">{r.display_name}</h2><p className="settings-caption">{r.identity_kind} · Requested <time dateTime={r.requested_at}>{reviewTime.format(new Date(r.requested_at))} UTC</time></p>
  {r.reviewed_at&&<p className="settings-caption">Reviewed <time dateTime={r.reviewed_at}>{reviewTime.format(new Date(r.reviewed_at))} UTC</time></p>}
  {r.last_decision&&r.last_decided_at&&<details className="border-t border-border pt-3 mt-3"><summary>Latest recorded decision</summary><p className="settings-caption mt-2">{r.last_decision} · <time dateTime={r.last_decided_at}>{reviewTime.format(new Date(r.last_decided_at))} UTC</time></p><p className="whitespace-pre-wrap break-words">{r.last_reason}</p></details>}
  {r.user_id===operatorId?<p className="settings-caption">Your own request requires another operator.</p>:(r.state==="pending"||r.state==="approved")&&<Form method="post" className="settings-form"><input type="hidden" name="user_id" value={r.user_id}/><input type="hidden" name="role" value={r.requested_role}/><label htmlFor={"reason-"+r.user_id+"-"+r.requested_role}>Decision reason</label><textarea id={"reason-"+r.user_id+"-"+r.requested_role} name="reason" required maxLength={500}/>{r.state==="pending"?<div className="flex flex-wrap gap-2"><button className="ButtonTrigger" name="decision" value="approved" disabled={busy}>Approve access</button><button className="workspace-secondary" name="decision" value="denied" disabled={busy}>Deny access</button></div>:<button className="workspace-secondary" name="decision" value="revoked" disabled={busy}>Revoke access</button>}</Form>}
 </section>)}
 {!queue.legacy&&(filters.cursor||queue.next)&&<nav className="workspace-pager" aria-label="Access request pages">{filters.cursor?<Link className="workspace-secondary" to={queueHref(filters)}>First page</Link>:<span/>}{queue.next?<Link className="workspace-secondary" to={queueHref(filters,queue.next)}>Next page</Link>:<span/>}</nav>}
 </section>}

export const headers=()=>({"Cache-Control":"private, no-store"});
