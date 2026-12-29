import {Link,useActionData,useLoaderData,useNavigation,type LoaderFunctionArgs,type ActionFunctionArgs} from "react-router";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {interviewHref} from "../domain/stage-b-recruitment";
import {PageContainer,PageHeader,Stack} from "../components/patterns";
import {InlineError,PendingRegion} from "../components/ui/feedback";
import "../styles-carbon-recruitment.css";
import {useRelationshipAvailability} from "../components/relationship-context";
import {InterviewList,InterviewQueueTabs} from "../components/stage-b-recruitment-interviews";
import {loadInterviews,changeInterview,recruitingEnabled} from "../server/queries/stage-b-recruitment";
export async function loader({request}:LoaderFunctionArgs){await requireWorkspaceMode(request,"recruiter");return {...await loadInterviews(request),enabled:await recruitingEnabled(request)};}
export async function action({request}:ActionFunctionArgs){await requireWorkspaceMode(request,"recruiter");const f=await request.clone().formData();const result=await changeInterview(request);return {...result,...(f.get("intent")==="block"?{blockId:String(f.get("id")??"")}:{})};}
export default function RecruitmentPipeline(){
 const d=useLoaderData<typeof loader>(),a=useActionData<typeof action>(),busy=useNavigation().state!=="idle",availability=useRelationshipAvailability().recruiting;
 return <PageContainer className="career-page"><PageHeader title="Interview pipeline" description="Manage proposed times, accepted interviews and outcomes." actions={d.enabled?<div className="career-actions"><Link className="workspace-secondary" to="/recruit/talent?saved=1">View shortlist</Link><Link className="ButtonTrigger" to="/recruit/talent">Find talent</Link></div>:undefined}/>
 <Stack gap="lg">{!d.enabled&&availability==="closed"&&!d.error&&<p className="career-quiet">New recruitment is paused. Existing history and cancellations remain available.</p>}{a?.error&&<InlineError title="Interview action unavailable" description={a.error}/>} {a?.success&&<p role="status" className="career-quiet">{a.success}</p>}{!d.focused&&<InterviewQueueTabs base="/recruit/pipeline" view={d.view} counts={d.counts}/>}<PendingRegion pending={busy} label="Updating interview…">{d.error?<InlineError title="Interviews unavailable" description={d.error}/>:<InterviewList items={d.items} participant={false} busy={busy} view={d.view} focused={d.focused}/>}</PendingRegion>{d.next_after&&<Link className="workspace-secondary" to={interviewHref("/recruit/pipeline",d.view,d.next_after)}>Next interviews</Link>}</Stack></PageContainer>;
}
export const headers=()=>({"Cache-Control":"private, no-store"});
