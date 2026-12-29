import "../styles-carbon-execution.css";
import {PageHeader} from "../components/patterns";
import {Form, Link, redirect, useActionData, useLoaderData, useNavigation, type ActionFunctionArgs} from "react-router";
import {useServerClock} from "../components/use-server-clock";
import {useState} from "react";
import {ClipboardCheck, Plus, Trash2} from "lucide-react";
import {z} from "zod";
import {requireAuth, hasRole} from "../server/auth";
import {createClient} from "../server/db/supabase/server";
import {EventNavigation} from "../components/event-navigation";
import {Notice} from "../components/workspace-ui";

const criterion=z.object({title:z.string(),weight_bps:z.number().int()});
const workspaceSchema=z.object({owner:z.boolean(),rubric_locked:z.boolean(),rubric:z.object({version:z.number(),criteria:z.array(criterion)}).nullable(),assignments:z.array(z.object({id:z.string(),name:z.string(),status:z.string(),version:z.number(),eligible:z.boolean()})),projects:z.array(z.object({id:z.string(),title:z.string(),description:z.string().nullable(),repo_url:z.string().nullable(),demo_url:z.string().nullable(),version:z.number(),assessed:z.number(),my_scores:z.array(z.number()).nullable()})),published_version:z.number()});
const uuid=z.string().uuid(),version=z.coerce.number().int().nonnegative();
const safeURL=(v:string|null)=>{try{const u=new URL(v??"");return ["https:","http:"].includes(u.protocol)?u.href:null}catch{return null}};
export async function loader({request,params}:ActionFunctionArgs){
 const auth=await requireAuth(request),eventId=uuid.parse(params.eventId),db=createClient(request);
 const [eventResult,assignment]=await Promise.all([db.from("events").select("id,title,owner_id,judging_enabled,submission_deadline,ends_at,published_at,cancelled_at").eq("id",eventId).maybeSingle(),db.from("event_judge_assignments").select("id,status,version").eq("event_id",eventId).eq("judge_id",auth.user!.id).maybeSingle()]);
 const event=eventResult.data;
 if(!event||eventResult.error||!event.judging_enabled)throw new Response("Judging unavailable",{status:404});
 const owner=event.owner_id===auth.user!.id&&hasRole(auth.profile,"organizer"),organizerPath=new URL(request.url).pathname.startsWith("/organize/");
 if(organizerPath&&!owner||!owner&&!assignment.data)throw new Response("Judging unavailable",{status:404});
 const eligible=owner||assignment.data?.status==="accepted";
 const raw=eligible?await db.rpc("my_judging_workspace",{p_event:eventId}):{data:null,error:null};
 const data=workspaceSchema.safeParse(raw.data);
 return {event,owner,assignment:assignment.data,workspace:data.success?data.data:null,error:eligible&&(!data.success||!!raw.error),keys:data.success?Object.fromEntries(data.data.projects.map(p=>[p.id,crypto.randomUUID()])):{},now:Date.now()};
}
export async function action({request,params}:ActionFunctionArgs){
 await requireAuth(request);const eventId=uuid.safeParse(params.eventId);if(!eventId.success)throw new Response("Judging unavailable",{status:404});
 const db=createClient(request),f=await request.formData(),intent=f.get("intent");let result:{error:{message:string}|null};
 const home=new URL(request.url).pathname;
 const invalid=()=>Response.json({error:"Check the fields and try again."},{status:400});
 if(intent==="rubric"){
  const v=version.safeParse(f.get("version")),titles=f.getAll("title"),weights=f.getAll("weight");
  if(!v.success||titles.length!==weights.length||titles.length<1||titles.length>10)return invalid();
  const criteria=titles.map((title,i)=>({title:String(title).trim(),weight_bps:/^\d{1,3}(\.\d{1,2})?$/.test(String(weights[i]))?Math.round(Number(weights[i])*100):0}));
  result=await db.rpc("save_my_event_rubric",{p_event:eventId.data,p_version:v.data,p_criteria:criteria});
 }else if(intent==="invite"){
  const email=z.string().email().max(254).safeParse(f.get("email"));if(!email.success)return invalid();
  result=await db.rpc("invite_my_event_judge",{p_event:eventId.data,p_email:email.data});
 }else if(intent==="decision"){
  const v=z.object({assignment:uuid,version,decision:z.enum(["accepted","declined","revoked"])}).safeParse(Object.fromEntries(f));
  if(!v.success)return invalid();
  result=await db.rpc("decide_event_judge_assignment",{p_assignment:v.data.assignment,p_version:v.data.version,p_decision:v.data.decision});
 }else if(intent==="assess"){
  const v=z.object({submission:uuid,rubric_version:version,submission_version:version,key:uuid}).safeParse(Object.fromEntries(f));
  const scores=f.getAll("score").map(x=>String(x));if(!v.success||scores.length<1||scores.some(x=>!/^\d{1,3}(\.\d{1,2})?$/.test(x)||Number(x)>100))return invalid();
  result=await db.rpc("submit_my_judge_assessment",{p_event:eventId.data,p_submission:v.data.submission,p_rubric_version:v.data.rubric_version,p_submission_version:v.data.submission_version,p_key:v.data.key,p_scores:scores.map(Number)});
 }else return invalid();
 if(result.error)return Response.json({error:result.error.message},{status:400});
 return redirect(home);
}
function RubricEditor({rubric,locked,busy}:{rubric:z.infer<typeof workspaceSchema>["rubric"];locked:boolean;busy:boolean}){
 const [rows,setRows]=useState((rubric?.criteria??[{title:"Impact",weight_bps:4000},{title:"Execution",weight_bps:3500},{title:"Originality",weight_bps:2500}]).map((c,i)=>({id:i,title:c.title,weight:c.weight_bps/100})));
 const total=rows.reduce((s,r)=>s+Math.round(r.weight*100),0)/100;
 if(locked&&rubric)return <section className="carbon-execution-sheet"><h2>Evaluation rubric</h2><p className="settings-caption">Locked · assessments exist for these criteria.</p><div className="space-y-4 mt-5">{rubric.criteria.map(c=><div key={c.title}><div className="flex justify-between gap-3 mb-2"><b>{c.title}</b><span>{c.weight_bps/100}%</span></div><div className="h-2 rounded-full bg-muted-surface" aria-hidden="true"><div className="h-2 rounded-full" style={{width:(c.weight_bps/100)+"%",background:"var(--work-accent)"}}/></div></div>)}</div><p className="settings-caption mt-5">100% allocated · version {rubric.version}</p></section>;
 return <section className="carbon-execution-sheet"><h2>Evaluation rubric</h2><p className="settings-caption">{locked?"Assessments exist. The rubric is locked.":"Set transparent criteria totaling 100%. Judges score each from 0 to 100."}</p>
 <Form method="post" className="settings-form"><input type="hidden" name="intent" value="rubric"/><input type="hidden" name="version" value={rubric?.version??0}/>
 {rows.map((row,i)=><div key={row.id} className="carbon-execution-rubric-row"><div className="min-w-0"><label htmlFor={"criterion-"+row.id}>Criterion {i+1}</label><input id={"criterion-"+row.id} name="title" required maxLength={100} value={row.title} disabled={locked} onChange={e=>setRows(rs=>rs.map(r=>r.id===row.id?{...r,title:e.target.value}:r))}/></div><div><label htmlFor={"weight-"+row.id}>Weight %</label><input id={"weight-"+row.id} name="weight" type="number" min=".01" max="100" step=".01" required value={row.weight} disabled={locked} onChange={e=>setRows(rs=>rs.map(r=>r.id===row.id?{...r,weight:Number(e.target.value)}:r))}/></div>{!locked&&<button type="button" className="workspace-secondary" aria-label={"Remove criterion "+(i+1)} disabled={rows.length===1} onClick={()=>setRows(rs=>rs.filter(r=>r.id!==row.id))}><Trash2 size={16}/></button>}</div>)}
 <div className="flex flex-wrap items-center justify-between gap-2"><b aria-live="polite">{total.toFixed(2)}% allocated</b>{!locked&&<button type="button" className="workspace-secondary" disabled={rows.length>=10} onClick={()=>setRows(rs=>[...rs,{id:Math.max(...rs.map(r=>r.id))+1,title:"",weight:0}])}><Plus size={16}/> Add criterion</button>}</div>
 {!locked&&<button className="ButtonTrigger" disabled={busy||total!==100}>Save rubric</button>}</Form></section>
}
type JudgeProject=z.infer<typeof workspaceSchema>["projects"][number];
type JudgeRubric=NonNullable<z.infer<typeof workspaceSchema>["rubric"]>;
function AssessmentForm({project:p,rubric,requestKey,busy}:{project:JudgeProject;rubric:JudgeRubric;requestKey:string;busy:boolean}){
 const [edit,setEdit]=useState<{rubric:JudgeRubric;projectVersion:number;key:string;values:string[]}|null>(null);
 const saved=rubric.criteria.map((_,i)=>p.my_scores?.[i]===undefined?"":String(p.my_scores[i]));
 const same=edit&&edit.rubric.version===rubric.version&&edit.projectVersion===p.version&&edit.values.length===saved.length&&edit.values.every((v,i)=>v.trim()!==""&&saved[i]!==""&&Number(v)===Number(saved[i]));
 if(same)setEdit(null);
 const current=edit&&!same?edit:null,stale=!!current&&(current.rubric.version!==rubric.version||current.projectVersion!==p.version),basis=current?.rubric??rubric,values=current?.values??saved;
 return <Form method="post" className="settings-form"><input type="hidden" name="intent" value="assess"/><input type="hidden" name="submission" value={p.id}/><input type="hidden" name="rubric_version" value={basis.version}/><input type="hidden" name="submission_version" value={current?.projectVersion??p.version}/><input type="hidden" name="key" value={current?.key??requestKey}/>
 {basis.criteria.map((c,i)=><div key={i}><label htmlFor={p.id+"-"+i}>{c.title} · {c.weight_bps/100}%</label><input id={p.id+"-"+i} name="score" type="number" min="0" max="100" step=".01" required value={values[i]??""} onChange={e=>{const next=values.slice();next[i]=e.currentTarget.value;setEdit({rubric:basis,projectVersion:current?.projectVersion??p.version,key:current?.key??requestKey,values:next});}}/></div>)}
 {stale&&<p role="status" className="settings-error">Rubric or project changed. Copy your scores before reviewing the latest version.</p>}
 {stale&&<button className="workspace-secondary" type="button" disabled={busy} onClick={()=>setEdit(null)}>Discard local scores and review latest version</button>}
 <button className="ButtonTrigger" disabled={busy||stale}>{p.my_scores?"Save revised assessment":"Submit complete assessment"}</button>{p.my_scores&&<p className="settings-caption">An assessment is recorded. Revisions preserve historical evidence.</p>}</Form>;
}
export default function EventJudging(){
 const d=useLoaderData<typeof loader>(),w=d.workspace,a=useActionData() as {error?:string}|undefined,busy=useNavigation().state!=="idle",now=useServerClock(d.now,[d.event.submission_deadline]),open=!!d.event.submission_deadline&&Date.parse(d.event.submission_deadline)<=now;
 const accepted=w?.assignments.filter(a=>a.status==="accepted"&&a.eligible).length??0,locked=!!w?.rubric_locked;
 return <section className="dashboard carbon-execution">{d.owner?<EventNavigation eventId={d.event.id} owner judging active="judging"/>:<Link className="workspace-back" to="/app/judging">← Judging invitations</Link>}<PageHeader title={d.owner?"Judging":"Review projects"} context={d.event.title}/>
 {a?.error&&<p role="alert" className="settings-error">{a.error}</p>}
 {!d.owner&&d.assignment?.status!=="accepted"?<section className="carbon-execution-sheet"><h2>Judging invitation</h2><p className="settings-caption">{d.assignment?.status==="pending"?"Accept only if you are not competing or otherwise conflicted.":"This invitation is "+d.assignment?.status+"."}</p>{d.assignment?.status==="pending"&&<Form method="post" className="flex flex-wrap gap-2"><input type="hidden" name="intent" value="decision"/><input type="hidden" name="assignment" value={d.assignment.id}/><input type="hidden" name="version" value={d.assignment.version}/><button className="ButtonTrigger" name="decision" value="accepted" disabled={busy}>Accept assignment</button><button className="workspace-secondary" data-carbon-press="off" name="decision" value="declined" disabled={busy}>Decline</button></Form>}</section>:d.error||!w?<Notice title="Judging unavailable" description="Check assignment eligibility or try refreshing."/>:<>
 {d.owner&&<><div className="carbon-execution-split"><RubricEditor key={w.rubric?.version??0} rubric={w.rubric} locked={locked} busy={busy}/><section className="carbon-execution-sheet"><h2>Judges</h2><p className="settings-caption">{accepted} eligible accepted {accepted===1?"judge":"judges"}. Invitations are in-app only; no email is sent.</p>{!w.published_version&&d.event.published_at&&!d.event.cancelled_at&&<Form method="post" className="settings-form"><input type="hidden" name="intent" value="invite"/><label htmlFor="judge-email">Existing Hyfe account email</label><input type="email" id="judge-email" name="email" required maxLength={254}/><button className="ButtonTrigger" disabled={busy}>Invite judge</button></Form>}{w.assignments.map(j=><div key={j.id} className="border-t border-border py-3 flex flex-wrap items-center justify-between gap-2"><div><b>{j.name}</b><p className="settings-caption">{j.status}{j.status==="accepted"&&!j.eligible?" · Eligibility changed":""}</p></div>{["accepted","pending"].includes(j.status)&&<Form method="post"><input type="hidden" name="intent" value="decision"/><input type="hidden" name="assignment" value={j.id}/><input type="hidden" name="version" value={j.version}/><button className="workspace-secondary" data-carbon-press="off" name="decision" value="revoked" disabled={busy}>Revoke</button></Form>}</div>)}</section></div><section className="carbon-execution-sheet"><h2>Assessment coverage</h2><p className="settings-caption">Every eligible accepted judge must complete each submitted project. Missing evidence never becomes zero.</p>{w.projects.map(p=><div key={p.id} className="border-t border-border py-3 flex justify-between gap-2"><b>{p.title}</b><span>{p.assessed} / {accepted} complete</span></div>)}{!w.projects.length&&<p>No submitted projects yet.</p>}<Link className="workspace-secondary mt-3" to={"/organize/events/"+d.event.id+"/outcomes"}>Review and publish outcomes</Link></section></>}
 {!d.owner&&(!open?<Notice title="Scoring opens after submissions close" description="Review the event and rubric before scoring." icon={ClipboardCheck}/>:!w.rubric?<Notice title="No rubric yet" description="The organizer must define the evaluation criteria."/>:!w.projects.length?<Notice title="No submitted projects" description="Eligible submissions appear here."/>:w.projects.map((p,index)=><details open={index===0} className="carbon-execution-sheet carbon-execution-assessment" key={p.id}><summary><strong>{p.title}</strong><span>{p.my_scores?"Assessment recorded":"Awaiting assessment"}</span></summary><p className="settings-caption whitespace-pre-wrap">{p.description}</p><div className="flex gap-3">{safeURL(p.repo_url)&&<a href={safeURL(p.repo_url)!} target="_blank" rel="noreferrer">Repository ↗</a>}{safeURL(p.demo_url)&&<a href={safeURL(p.demo_url)!} target="_blank" rel="noreferrer">Demo ↗</a>}</div><AssessmentForm project={p} rubric={w.rubric!} requestKey={d.keys[p.id]} busy={busy}/></details>))}
 </>}</section>
}
