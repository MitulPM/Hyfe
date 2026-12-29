import {RouteForm} from "../components/route-form";
import {Form,Link,redirect,useActionData,useLoaderData,useNavigation,type ActionFunctionArgs} from "react-router";
import {createSubmission} from "../server/commands";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {submissionWindowAvailable} from "../domain/event-journey";
import {createClient} from "../server/db/supabase/server";
import {Heading,Notice} from "../components/workspace-ui";
import {Code2,ArrowLeft,ArrowRight,Link2} from "lucide-react";
import {z} from "zod";
const uuid=z.string().uuid();
export async function loader({request}:ActionFunctionArgs){
 const auth=await requireWorkspaceMode(request,"participant"),db=createClient(request),params=new URL(request.url).searchParams,requested=uuid.safeParse(params.get("event")),selectedTeam=uuid.safeParse(params.get("team"));
 let query=db.from("team_members").select("team_id,event_id,teams!team_members_team_id_fkey(id,name,archived_at,events(title,published_at,cancelled_at,submission_deadline))").eq("user_id",auth.user!.id).is("left_at",null);
 if(requested.success)query=query.eq("event_id",requested.data);
 if(selectedTeam.success)query=query.eq("team_id",selectedTeam.data);
 const result=await query.limit(100);
 type Team={id:string;name:string;archived_at:string|null;events?:{title:string;published_at:string|null;cancelled_at:string|null;submission_deadline:string|null}|null};
 const teams=(result.data??[]).flatMap(m=>{const t=m.teams as unknown as Team|Team[]|null;return (Array.isArray(t)?t:t?[t]:[]).map(team=>({...team,eventId:m.event_id}));});
 const now=Date.now(),eligible=teams.filter(t=>!t.archived_at&&!!t.events&&submissionWindowAvailable(t.events,now));
 if(result.error||!eligible.length)return {teams:[],selected:"",error:!!result.error,event:requested.success?requested.data:null};
 const existing=await db.from("submissions").select("id,team_id,event_id").in("team_id",eligible.map(t=>t.id)).in("status",["draft","submitted"]).limit(100);
 if(existing.error)return {teams:[],selected:"",error:true,event:requested.success?requested.data:null};
 const already=selectedTeam.success?existing.data?.find(p=>p.team_id===selectedTeam.data&&eligible.some(t=>t.id===p.team_id&&t.eventId===p.event_id)):null;
 if(already)throw redirect("/submissions/"+already.id);
 const remaining=eligible.filter(t=>!existing.data?.some(p=>p.team_id===t.id&&p.event_id===t.eventId));
 return {teams:remaining,selected:selectedTeam.success&&remaining.some(t=>t.id===selectedTeam.data)?selectedTeam.data:remaining.length===1?remaining[0].id:"",error:false,event:requested.success?requested.data:null};
}
export async function action({request}:ActionFunctionArgs){
 const auth=await requireWorkspaceMode(request,"participant"),form=await request.formData(),team=uuid.safeParse(form.get("team_id"));
 if(!team.success)return Response.json({error:"Choose a team you belong to."},{status:400});
 const {data:membership,error}=await createClient(request).from("team_members").select("event_id").eq("team_id",team.data).eq("user_id",auth.user!.id).is("left_at",null).maybeSingle();
 if(error||!membership)return Response.json({error:"This team is not available to you."},{status:403});
 form.set("event_id",membership.event_id);
 const result=await createSubmission(request,form);
 if(result.error)return Response.json({error:result.error==="submission_already_exists"?"This team already has a project. Open it from Projects.":result.error==="validation_failed"?"Check the highlighted project information.":result.error,issues:result.issues},{status:400});
 return redirect("/submissions/"+result.submission!.id);
}
export default function CreateSubmission(){
 const {teams,selected,error,event}=useLoaderData<typeof loader>(),action=useActionData() as {error?:string;issues?:{fieldErrors?:Record<string,string[]>}}|undefined,pending=useNavigation().state!=="idle";
 return <section className="dashboard project-create"><Link className="workspace-back" to={event?"/app/events/"+event:"/app/submissions"}><ArrowLeft size={16}/> {event?"Event workspace":"Projects"}</Link><Heading title="Create a project draft" description="Give your team's work a name. You can complete and revise the draft before submitting."/>
 {error?<Notice icon={Code2} title="Teams unavailable" description="Refresh before creating a project."/>:!teams.length?<Notice title="No eligible teams" description="Join a team in an event with an open submission window." href="/app/events" label="My events" icon={Code2}/>:<RouteForm method="post" className="project-draft-grid">
 <section className="dash-panel settings-form"><h2>Project details</h2>{action?.error&&<p className="settings-error" role="alert">{action.error}</p>}<label htmlFor="team_id">Team</label><select id="team_id" name="team_id" defaultValue={selected} required><option value="" disabled>Select your team</option>{teams.map(t=><option key={t.id} value={t.id}>{t.name}{t.events?.title?" · "+t.events.title:""}</option>)}</select>
 <label htmlFor="field-title">Title</label><input id="field-title" name="title" placeholder="e.g. Project Nebula" required maxLength={200} aria-invalid={!!action?.issues?.fieldErrors?.title}/>
 {action?.issues?.fieldErrors?.title&&<p className="settings-caption">{action.issues.fieldErrors.title.join(". ")}</p>}
 <label htmlFor="field-description">Description <span>Optional for now</span></label><textarea id="field-description" name="description" maxLength={5000} rows={5} placeholder="What are you building, and why?"/>
 <button className="ButtonTrigger" type="submit" disabled={pending}>{pending?"Creating draft…":"Create draft"} <ArrowRight size={16}/></button></section>
 <section className="dash-panel settings-form"><h2 className="flex items-center gap-2"><Link2 size={20}/> Project links</h2><p className="settings-caption">A repository or demo link is required before submission, but you can add one later.</p><label htmlFor="field-repo">Repository URL</label><input id="field-repo" name="repo_url" type="url" placeholder="https://…" aria-invalid={!!action?.issues?.fieldErrors?.repo_url}/>{action?.issues?.fieldErrors?.repo_url&&<p className="settings-caption">{action.issues.fieldErrors.repo_url.join(". ")}</p>}
 <label htmlFor="field-demo">Demo URL</label><input id="field-demo" name="demo_url" type="url" placeholder="https://…" aria-invalid={!!action?.issues?.fieldErrors?.demo_url}/>{action?.issues?.fieldErrors?.demo_url&&<p className="settings-caption">{action.issues.fieldErrors.demo_url.join(". ")}</p>}
 <p className="settings-caption">Your draft remains available to eligible teammates. Submitting it is a separate explicit action.</p></section></RouteForm>}</section>
}
