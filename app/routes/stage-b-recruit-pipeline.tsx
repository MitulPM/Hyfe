import {Link,useActionData,useLoaderData,useNavigation,type LoaderFunctionArgs,type ActionFunctionArgs} from "react-router";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {interviewHref} from "../domain/stage-b-recruitment";
import {Heading,Notice} from "../components/workspace-ui";
import {InterviewList,InterviewQueueTabs} from "../components/stage-b-recruitment-interviews";
import {loadInterviews,changeInterview,recruitingEnabled} from "../server/queries/stage-b-recruitment";
export async function loader({request}:LoaderFunctionArgs){await requireWorkspaceMode(request,"recruiter");return {...await loadInterviews(request),enabled:await recruitingEnabled(request)};}
export async function action({request}:ActionFunctionArgs){await requireWorkspaceMode(request,"recruiter");return changeInterview(request);}
export default function RecruitmentPipeline(){
 const d=useLoaderData<typeof loader>(),a=useActionData<typeof action>(),busy=useNavigation().state!=="idle";
 return <main className="dashboard space-y-6"><Heading kicker="Recruitment" title="Interview pipeline" description="Track proposed times, participant decisions and outcomes." action={d.enabled?<Link className="ButtonTrigger" to="/recruit/talent">Find talent</Link>:undefined}/>{d.enabled&&<Link className="workspace-secondary" to="/recruit/talent?saved=1">View shortlist</Link>}{d.focused&&<Link className="workspace-secondary" to="/recruit/pipeline">View all interviews</Link>}{!d.enabled&&<p className="settings-caption">New recruitment is paused. You can review existing interview history and cancel outstanding requests.</p>}{a?.error&&<p role="alert" className="text-destructive-dark">{a.error}</p>}{a?.success&&<p role="status">{a.success}</p>}{!d.focused&&<InterviewQueueTabs base="/recruit/pipeline" view={d.view} counts={d.counts}/>} {d.error?<Notice title="Interviews unavailable" description={d.error}/>:<InterviewList items={d.items} participant={false} busy={busy} view={d.view}/>} {d.next_after&&<Link className="workspace-secondary" to={interviewHref("/recruit/pipeline",d.view,d.next_after)}>Next interviews</Link>}</main>;
}

export const headers=()=>({"Cache-Control":"private, no-store"});
