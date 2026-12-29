import {Form,Link,redirect,useActionData,useLoaderData,useNavigation,type ActionFunctionArgs} from "react-router";
import {requireAuth,hasRole} from "../server/auth";
import {createClient} from "../server/db/supabase/server";
import {useReceiptForm} from "../components/use-receipt-form";
import {EventNavigation} from "../components/event-navigation";
import {Heading} from "../components/workspace-ui";
import {z} from "zod";
import {modeHref,modeForLocation} from "../domain/workspace-mode";
export async function loader({request,params}:ActionFunctionArgs){
 const auth=await requireAuth(request);const db=createClient(request);
 if(!z.string().uuid().safeParse(params.submissionId).success)throw new Response("Submission not found",{status:404});
 const {data:submission,error}=await db.from("submissions").select("*,events(title,submission_deadline,owner_id,judging_enabled,cancelled_at)").eq("id",params.submissionId).maybeSingle();
 if(error||!submission)throw new Response("Submission not found",{status:404});
 const {data:membership}=await db.from("team_members").select("id").eq("team_id",submission.team_id).eq("user_id",auth.user!.id).is("left_at",null).maybeSingle();
 const {data:history,error:historyError}=await db.from("submission_revisions").select("version,recorded_at").eq("submission_id",submission.id).order("version",{ascending:false});
 const owner=submission.events?.owner_id===auth.user!.id&&hasRole(auth.profile,"organizer");
 return {submission,owner,mayEdit:!!membership,now:Date.now(),history:history??[],historyError:!!historyError,mode:modeForLocation(new URL(request.url).pathname,new URL(request.url).search)};
}
export async function action({request,params}:ActionFunctionArgs){
 await requireAuth(request);const form=await request.formData();
 const parsed=z.object({action:z.enum(["save","submit","withdraw"]),version:z.coerce.number().int().positive(),title:z.string().max(200).optional(),description:z.string().max(5000).optional(),repo_url:z.string().max(2048).optional(),demo_url:z.string().max(2048).optional()}).safeParse(Object.fromEntries(form.entries()));
 if(!parsed.success||!z.string().uuid().safeParse(params.submissionId).success)return Response.json({error:"Invalid submission changes."},{status:400});
 const v=parsed.data;const {error}=await createClient(request).rpc("change_my_submission",{p_id:params.submissionId,p_expected_version:v.version,p_action:v.action,p_title:v.title??null,p_description:v.description??null,p_repo:v.repo_url??null,p_demo:v.demo_url??null});
 if(error)return Response.json({error:error.message},{status:error.code==="40001"?409:400});
 return redirect("/submissions/"+params.submissionId);
}
export default function SubmissionDetail(){
 const {submission:s,mayEdit,history,historyError,mode,owner,now}=useLoaderData<typeof loader>();const pending=useNavigation().state!=="idle";const action=useActionData() as {error?:string}|undefined;const draftForm=useReceiptForm(s.version,action?.error);const canEditDraft=mayEdit&&!s.events?.cancelled_at&&!!s.events?.submission_deadline&&Date.parse(s.events.submission_deadline)>=(now??Date.now());
 return <section className="dashboard"><EventNavigation eventId={s.event_id} owner={!!owner} judging={s.events?.judging_enabled} active="projects"/><Heading title={s.title} description={s.events?.title??"Event project"}/><div className="settings-grid"><section className="dash-panel"><h2>Project details</h2>{s.events?.cancelled_at&&<p role="status" className="settings-caption">Event cancelled. This project remains available as historical evidence.</p>}<p className="feature-caption"><span className="workspace-signal"/>{s.status} · Version {s.version}</p>{action?.error&&<p role="alert" className="settings-error">{action.error}</p>}{canEditDraft&&s.status==="draft"?<><Form method="post" className="settings-form" {...draftForm}><input type="hidden" name="version" value={s.version}/><label htmlFor="project-title">Title</label><input id="project-title" name="title" defaultValue={s.title} maxLength={200} required/><label htmlFor="project-description">Description</label><textarea id="project-description" name="description" defaultValue={s.description??""} maxLength={5000}/><label htmlFor="repo">Repository URL</label><input id="repo" name="repo_url" type="url" defaultValue={s.repo_url??""}/><label htmlFor="demo">Demo URL</label><input id="demo" name="demo_url" type="url" defaultValue={s.demo_url??""}/><button className="ButtonTrigger" name="action" value="save" disabled={pending}>Save draft</button></Form><Form method="post" className="settings-form"><input type="hidden" name="version" value={s.version}/><p>Submit the saved version when your team is ready.</p><button className="workspace-secondary" name="action" value="submit" disabled={pending}>Submit saved project</button></Form></>:<>{mayEdit&&s.status==="draft"&&!s.events?.cancelled_at&&!canEditDraft&&<p role="status" className="settings-caption">Submission window closed or dates not confirmed.</p>}<p>{s.description||"No description"}</p>{[s.repo_url,s.demo_url].filter((u):u is string=>typeof u==="string"&&/^https?:\/\//.test(u)).map(u=><p key={u}><a href={u} rel="noreferrer" target="_blank">{u}</a></p>)}</>}{mayEdit&&s.status==="submitted"&&<details><summary>Withdraw submission</summary><p>The submitted version remains in the history.</p><Form method="post"><input type="hidden" name="version" value={s.version}/><button className="workspace-secondary" name="action" value="withdraw" disabled={pending}>Confirm withdrawal</button></Form></details>}</section><section className="dash-panel"><h2>History</h2><p className="settings-caption">Deadline: {s.events?.submission_deadline?new Date(s.events.submission_deadline).toISOString():"Not set"}</p>{historyError?<p role="alert">History unavailable.</p>:history.length?history.map(h=><p key={h.version}>Version {h.version} · {new Date(h.recorded_at).toLocaleString()}</p>):<p>No recorded revisions yet.</p>}</section></div></section>;
}
