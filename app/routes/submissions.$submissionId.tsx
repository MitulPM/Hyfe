import {useState} from "react";
import "../styles-carbon-execution.css";
import {PageHeader, DateTime} from "../components/patterns";
import {Field} from "../components/ui/field";
import {Input, Textarea} from "../components/ui/input";
import {Status} from "../components/ui/feedback";
import {Form, Link, redirect, useActionData, useLoaderData, useNavigation, type ActionFunctionArgs} from "react-router";
import {requireAuth, hasRole} from "../server/auth";
import {createClient} from "../server/db/supabase/server";

import {useServerClock} from "../components/use-server-clock";
import {EventNavigation} from "../components/event-navigation";

import {z} from "zod";
import {historicalProject, safeProjectLink} from "../domain/submission-history";
import {eventTimeLabel} from "../domain/event-time";
import {boundedPage} from "../domain/discovery";
import {modeHref, modeForLocation} from "../domain/workspace-mode";
export async function loader({request,params}:ActionFunctionArgs){
 const auth=await requireAuth(request);const db=createClient(request);
 if(!z.string().uuid().safeParse(params.submissionId).success)throw new Response("Submission not found",{status:404});
 const {data:submission,error}=await db.from("submissions").select("*,events(title,submission_deadline,timezone,owner_id,judging_enabled,cancelled_at)").eq("id",params.submissionId).maybeSingle();
 if(error||!submission)throw new Response("Submission not found",{status:404});
 const {data:membership}=await db.from("team_members").select("id").eq("team_id",submission.team_id).eq("user_id",auth.user!.id).is("left_at",null).maybeSingle();
 const page=boundedPage(new URL(request.url).searchParams.get("history")),from=(page-1)*15;
 const {data:rawHistory,error:historyError}=await db.from("submission_revisions").select("version,recorded_at,snapshot").eq("submission_id",submission.id).order("version",{ascending:false}).range(from,from+15);
 const history=(rawHistory??[]).slice(0,15).map(h=>({version:h.version,recorded_at:h.recorded_at,project:historicalProject(h.snapshot,submission,h.version)}));
 const owner=submission.events?.owner_id===auth.user!.id&&hasRole(auth.profile,"organizer");
 return {submission,owner,mayEdit:!!membership,now:Date.now(),history,historyPage:page,historyNext:(rawHistory??[]).length>15,historyError:!!historyError,mode:modeForLocation(new URL(request.url).pathname,new URL(request.url).search)};
}
export async function action({request,params}:ActionFunctionArgs){
 await requireAuth(request);const form=await request.formData();
 const parsed=z.object({action:z.enum(["save","submit","withdraw"]),version:z.coerce.number().int().positive(),title:z.string().trim().max(200).optional(),description:z.string().max(5000).optional(),repo_url:z.string().trim().max(2048).optional(),demo_url:z.string().trim().max(2048).optional()}).safeParse(Object.fromEntries(form.entries()));
 if(!parsed.success||!z.string().uuid().safeParse(params.submissionId).success)return Response.json({error:"Invalid submission changes."},{status:400});
 if(parsed.data.action==="save"&&[parsed.data.repo_url,parsed.data.demo_url].some(v=>!!v&&!safeProjectLink(v)))return Response.json({error:"Enter a valid HTTP or HTTPS project link."},{status:400});
 const v=parsed.data;const {error}=await createClient(request).rpc("change_my_submission",{p_id:params.submissionId,p_expected_version:v.version,p_action:v.action,p_title:v.title??null,p_description:v.description??null,p_repo:v.repo_url??null,p_demo:v.demo_url??null});
 if(error)return Response.json({error:error.message},{status:error.code==="40001"?409:400});
 return redirect("/submissions/"+params.submissionId);
}
type ProjectDraftFields={title:string;description:string;repo_url:string;demo_url:string};
function draftFields(s:{title:string;description:string|null;repo_url:string|null;demo_url:string|null}):ProjectDraftFields{return {title:s.title,description:s.description??"",repo_url:s.repo_url??"",demo_url:s.demo_url??""};}
function matchesSaved(d:ProjectDraftFields,s:ProjectDraftFields){return d.title.trim()===s.title&&d.description===s.description&&d.repo_url.trim()===s.repo_url&&d.demo_url.trim()===s.demo_url;}
function DraftEditor({s,pending,canSave}:{s:{id:string;version:number;title:string;description:string|null;repo_url:string|null;demo_url:string|null};pending:boolean;canSave:boolean}){
 const saved=draftFields(s),[edit,setEdit]=useState<{version:number;fields:ProjectDraftFields}|null>(null);
 if(edit&&matchesSaved(edit.fields,saved))setEdit(null);
 const dirty=!!edit&&!matchesSaved(edit.fields,saved),stale=dirty&&edit.version!==s.version,fields=dirty?edit.fields:saved,version=dirty?edit.version:s.version;
 const change=(key:keyof ProjectDraftFields,value:string)=>setEdit({version,fields:{...fields,[key]:value}});
 return <><Form method="post" className="settings-form"><input type="hidden" name="version" value={version}/>
 <Field id="project-title" label="Title" required><Input name="title" value={fields.title} onChange={e=>change("title",e.currentTarget.value)} maxLength={200}/></Field>
 <Field id="project-description" label="Description"><Textarea name="description" value={fields.description} onChange={e=>change("description",e.currentTarget.value)} rows={8} maxLength={5000}/></Field>
 <Field id="repo" label="Repository URL" optional><Input name="repo_url" type="url" value={fields.repo_url} onChange={e=>change("repo_url",e.currentTarget.value)}/></Field>
 <Field id="demo" label="Demo URL" optional><Input name="demo_url" type="url" value={fields.demo_url} onChange={e=>change("demo_url",e.currentTarget.value)}/></Field>
 {stale&&<p role="status" className="settings-error">Saved version {s.version} differs from the version {version} you edited. Copy your changes before loading the latest version.</p>}
 {dirty&&!stale&&<p role="status" className="settings-caption">Unsaved changes.</p>}
 <button className={dirty&&!stale?"ButtonTrigger":"workspace-secondary"} name="action" value="save" disabled={pending||!canSave||stale}>Save draft</button>
 {stale&&<button type="button" className="workspace-secondary" onClick={()=>setEdit(null)} disabled={pending}>Discard local edits and review latest version</button>}</Form>
 <Form method="post" className="settings-form"><input type="hidden" name="version" value={version}/><p className="settings-caption">{dirty?"Save or discard local edits before submitting.":`Submit saved version ${version} when your team is ready.`}</p><button className={!dirty&&canSave?"ButtonTrigger":"workspace-secondary"} name="action" value="submit" disabled={pending||!canSave||dirty}>Submit saved project</button></Form></>;
}
export default function SubmissionDetail(){
 const {submission:s,mayEdit,history,historyPage,historyNext,historyError,mode,owner,now:serverNow}=useLoaderData<typeof loader>();const pending=useNavigation().state!=="idle";const action=useActionData() as {error?:string}|undefined;const now=useServerClock(serverNow,[s.events?.submission_deadline]);const deadline=s.events?.submission_deadline?Date.parse(s.events.submission_deadline):NaN;const canShowDraft=mayEdit&&!s.events?.cancelled_at&&deadline>=serverNow;const canEditDraft=canShowDraft&&deadline>=now;
 return <section className="dashboard carbon-execution"><EventNavigation eventId={s.event_id} owner={!!owner} judging={s.events?.judging_enabled} active="projects"/><PageHeader title={s.title} context={s.events?.title??"Event project"}/><div className="carbon-execution-meta"><Status label={s.status} kind={s.status==="submitted"?"success":"neutral"}/><span>Version {s.version}</span><span>Deadline: {eventTimeLabel(s.events?.submission_deadline,s.events?.timezone)??"Not set"}</span></div><div className="carbon-execution-split"><section className="carbon-execution-sheet"><h2>Project details</h2>{s.events?.cancelled_at&&<p role="status" className="settings-caption">Event cancelled. This project remains available as historical evidence.</p>}{action?.error&&<p role="alert" className="settings-error">{action.error}</p>}{canShowDraft&&s.status==="draft"?<>{!canEditDraft&&<p role="status" className="settings-caption">The submission deadline has passed. Your unsaved text remains here for copying; new changes cannot be saved.</p>}<DraftEditor key={s.id} s={s} pending={pending} canSave={canEditDraft}/></>:<>{mayEdit&&s.status==="draft"&&!s.events?.cancelled_at&&!canEditDraft&&<p role="status" className="settings-caption">Submission window closed or dates not confirmed.</p>}<p>{s.description||"No description"}</p>{[s.repo_url,s.demo_url].filter((u):u is string=>typeof u==="string"&&/^https?:\/\//.test(u)).map(u=><p key={u}><a href={u} rel="noreferrer" target="_blank">{u}</a></p>)}</>}{mayEdit&&s.status==="submitted"&&<details><summary>Withdraw submission</summary><p>The submitted version remains in the history.</p><Form method="post"><input type="hidden" name="version" value={s.version}/><button className="workspace-secondary" data-carbon-variant="destructive" data-carbon-press="off" name="action" value="withdraw" disabled={pending}>Confirm withdrawal</button></Form></details>}</section><section className="carbon-execution-sheet"><h2>History</h2>{historyError?<p role="alert">History unavailable.</p>:history.length?history.map(h=><details className="project-revision" key={h.version}><summary>Version {h.version}{h.project?" · "+h.project.status:""} · <DateTime value={h.recorded_at}/></summary>{h.project?<div><h3>{h.project.title}</h3><p>{h.project.description||"No description recorded"}</p>{[["Repository",safeProjectLink(h.project.repo_url)],["Demo",safeProjectLink(h.project.demo_url)]].filter(([,url])=>url).map(([label,url])=><p key={label}><a href={url!} target="_blank" rel="noreferrer">{label}</a></p>)}</div>:<p>Exact contents unavailable for this version.</p>}</details>):<p>No recorded revisions yet.</p>}{(historyPage>1||historyNext)&&<nav aria-label="Project history pages" className="workspace-pager">{historyPage>1?<Link className="workspace-secondary" to={modeHref("/submissions/"+s.id+"?history="+(historyPage-1),mode)}>Previous</Link>:<span/>}<span>Page {historyPage}</span>{historyNext?<Link className="workspace-secondary" to={modeHref("/submissions/"+s.id+"?history="+(historyPage+1),mode)}>Next</Link>:<span/>}</nav>}</section></div></section>;
}
