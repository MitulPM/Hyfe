import {Form,Link,useActionData,useLoaderData,useNavigation,type LoaderFunctionArgs,type ActionFunctionArgs} from "react-router";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {createClient} from "../server/db/supabase/server";
import {Heading,Notice} from "../components/workspace-ui";
import {InterviewList,InterviewQueueTabs} from "../components/stage-b-recruitment-interviews";
import {loadInterviews,changeInterview,recruitingEnabled} from "../server/queries/stage-b-recruitment";
import {mutationError,requestIsSameSite,interviewHref} from "../domain/stage-b-recruitment";
export async function loader({request}:LoaderFunctionArgs){
 await requireWorkspaceMode(request,"participant");const enabled=await recruitingEnabled(request);let skills:string[]=[];
 if(enabled){const {data}=await createClient(request).rpc("my_talent_skills");if(Array.isArray(data)&&data.every(s=>typeof s==="string"))skills=data;}
 return {...await loadInterviews(request),enabled,skills};
}
export async function action({request}:ActionFunctionArgs){
 await requireWorkspaceMode(request,"participant");if(!requestIsSameSite(request))return {error:"Invalid request."};
 const f=await request.clone().formData();if(f.get("intent")!=="skills")return changeInterview(request);
 const raw=f.get("skills");if(typeof raw!=="string"||raw.length>400)return {error:"Choose up to 12 skill labels."};
 const skills=raw.split(",").map(v=>v.trim()).filter(Boolean);if(skills.length>12||skills.some(s=>s.length>32))return {error:"Enter up to 12 skills, each at most 32 characters."};
 const {error}=await createClient(request).rpc("save_my_talent_skills",{p_skills:skills});return {error:mutationError(error),success:!error?"Skills saved.":undefined};
}
export default function ParticipantInterviews(){
 const d=useLoaderData<typeof loader>(),a=useActionData<typeof action>(),busy=useNavigation().state!=="idle";
 return <main className="dashboard space-y-6"><Heading kicker="Career" title="Interview requests" description="Decide which opportunities to pursue. You stay in control of your visibility and availability." action={<Link className="workspace-secondary" to="/app/me">Privacy settings</Link>}/><Link className="workspace-secondary" to="/app/talent-evidence">Your project evidence</Link>{d.focused&&<Link className="workspace-secondary" to="/app/interviews">View all interviews</Link>}{!d.enabled&&<p className="settings-caption">New recruitment is paused. Existing requests may still be declined or cancelled.</p>}{a?.error&&<p role="alert" className="text-destructive-dark">{a.error}</p>}{a?.success&&<p role="status">{a.success}</p>}{!d.focused&&<InterviewQueueTabs base="/app/interviews" view={d.view} counts={d.counts}/>} {d.error?<Notice title="Interview history unavailable" description={d.error}/>:<InterviewList items={d.items} participant busy={busy} view={d.view}/>} {d.next_after&&<Link className="workspace-secondary" to={interviewHref("/app/interviews",d.view,d.next_after)}>Next interviews</Link>}{d.enabled&&<section className="dash-panel"><h2>Skills on your talent profile</h2><p className="settings-caption">Skills are self-reported, never a badge or inferred score. They appear only when you allow discovery and eligible work is published.</p><Form method="post" className="settings-form"><input type="hidden" name="intent" value="skills"/><label htmlFor="career-skills">Comma-separated skills (up to 12)</label><input id="career-skills" name="skills" defaultValue={d.skills.join(", ")} maxLength={400} placeholder="TypeScript, product design"/><button className="workspace-secondary" disabled={busy}>Save skills</button></Form></section>}</main>;
}

export const headers=()=>({"Cache-Control":"private, no-store"});
