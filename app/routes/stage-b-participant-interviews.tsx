import {Form,Link,useActionData,useLoaderData,useNavigation,type LoaderFunctionArgs,type ActionFunctionArgs} from "react-router";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {createClient} from "../server/db/supabase/server";
import {PageContainer,PageHeader,Section,Stack} from "../components/patterns";
import {InlineError,PendingRegion} from "../components/ui/feedback";
import {Field,FormActions} from "../components/ui/field";
import {Input} from "../components/ui/input";
import {Button} from "../components/ui/button";
import "../styles-carbon-recruitment.css";
import {useRelationshipAvailability} from "../components/relationship-context";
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
 const f=await request.clone().formData();if(f.get("intent")!=="skills"){const result=await changeInterview(request);return {...result,...(f.get("intent")==="block"?{blockId:String(f.get("id")??"")}:{})};}
 const raw=f.get("skills");if(typeof raw!=="string"||raw.length>400)return {error:"Choose up to 12 skill labels."};
 const skills=raw.split(",").map(v=>v.trim()).filter(Boolean);if(skills.length>12||skills.some(s=>s.length>32))return {error:"Enter up to 12 skills, each at most 32 characters."};
 const {error}=await createClient(request).rpc("save_my_talent_skills",{p_skills:skills});return {error:mutationError(error),success:!error?"Skills saved.":undefined};
}
export default function ParticipantInterviews(){
 const d=useLoaderData<typeof loader>(),a=useActionData<typeof action>(),busy=useNavigation().state!=="idle",availability=useRelationshipAvailability().recruiting;
 return <PageContainer className="career-page"><PageHeader context="Career" title="Interview requests" description="Choose which opportunities to pursue and which times to accept." actions={<div className="career-actions"><Link className="workspace-secondary" to="/app/me">Privacy settings</Link><Link className="workspace-secondary" to="/app/talent-evidence">Your project evidence</Link></div>}/>
 <Stack gap="lg">{!d.enabled&&availability==="closed"&&!d.error&&<p className="career-quiet">New recruitment is paused. Existing requests may still be declined or cancelled.</p>}{a?.error&&<InlineError title="Action unavailable" description={a.error}/>} {a?.success&&<p role="status" className="career-quiet">{a.success}</p>}{!d.focused&&<InterviewQueueTabs base="/app/interviews" view={d.view} counts={d.counts}/>}<PendingRegion pending={busy} label="Updating interview…">{d.error?<InlineError title="Interview history unavailable" description={d.error}/>:<InterviewList items={d.items} participant busy={busy} view={d.view} focused={d.focused}/>}</PendingRegion>{d.next_after&&<Link className="workspace-secondary" to={interviewHref("/app/interviews",d.view,d.next_after)}>Next interviews</Link>}
 {d.enabled&&!d.focused&&<Section title="Skills on your talent profile" className="career-section-rule" description="Self-reported labels appear only with your visibility choice and eligible project evidence."><Form method="post" className="career-form"><input type="hidden" name="intent" value="skills"/><Field label="Comma-separated skills (up to 12)" id="career-skills"><Input name="skills" defaultValue={d.skills.join(", ")} maxLength={400} placeholder="TypeScript, product design"/></Field><FormActions><Button variant="outline" disabled={busy}>Save skills</Button></FormActions></Form></Section>}</Stack></PageContainer>;
}
export const headers=()=>({"Cache-Control":"private, no-store"});
