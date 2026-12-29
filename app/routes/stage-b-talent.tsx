import {Link,useLoaderData,useNavigation,type LoaderFunctionArgs} from "react-router";
import {ArrowRight,Bookmark} from "lucide-react";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {AppliedFilters,CollectionStatus,CollectionToolbar,ContextNav,PageContainer,PageHeader,RecordList,Stack,collectionHref} from "../components/patterns";
import {EmptyState,InlineError,Status} from "../components/ui/feedback";
import "../styles-carbon-recruitment.css";
import {useRelationshipAvailability} from "../components/relationship-context";
import {loadTalent} from "../server/queries/stage-b-recruitment";
import {safeId,safeQuery} from "../domain/stage-b-recruitment";
export async function loader({request}:LoaderFunctionArgs){
 await requireWorkspaceMode(request,"recruiter");
 const url=new URL(request.url);const query=safeQuery(url.searchParams.get("q")),saved=url.searchParams.get("saved")==="1",event=safeId(url.searchParams.get("event")),after=safeId(url.searchParams.get("after"));
 return {...await loadTalent(request,{query,saved,event,after}),query,saved,event};
}
export default function TalentDirectory(){
 const data=useLoaderData<typeof loader>();const availability=useRelationshipAvailability().recruiting;const busy=useNavigation().state!=="idle";
 const params=new URLSearchParams();if(data.query)params.set("q",data.query);if(data.saved)params.set("saved","1");if(data.event)params.set("event",data.event);
 const href=(patch:Record<string,string|null>)=>collectionHref("/recruit/talent",params,patch,["after"]);
 const context=data.event?[{id:"event",label:"Current event",removeTo:href({event:null})}]:[];
 return <PageContainer className="career-page"><PageHeader title={data.saved?"Shortlisted talent":"Find talent"} description="Discover people through eligible project evidence, with their consent." actions={<Link to="/recruit/pipeline" className="workspace-secondary">Interview pipeline <ArrowRight size={15} aria-hidden="true"/></Link>}/>
 {!data.enabled?<EmptyState kind={availability==="closed"?"gate-closed":"schema-unavailable"} title={availability==="closed"?"Recruiting isn't open yet":"Recruiting unavailable"} description={availability==="closed"?"New participant discovery is paused. Existing interview history remains available.":availability==="schema-missing"?"The relationship workflow is not installed in this deployment.":"Recruiting availability could not be confirmed. Try refreshing."}/>:<Stack gap="lg">
 <ContextNav label="Talent views" active={data.saved?"saved":"all"} items={[{id:"all",label:"All talent",to:href({saved:null})},{id:"saved",label:"Shortlisted",to:href({saved:"1"})}]}/>
 <CollectionToolbar action="/recruit/talent" label="Talent filters" search={{name:"q",label:"Search published work or skills",value:data.query,maxLength:100,placeholder:"Name, skill or hackathon"}} hidden={{...(data.saved?{saved:"1"}:{}),...(data.event?{event:data.event}:{})}} pending={busy} submitLabel="Search" >{data.query&&<Link className="hyfe-pattern-textlink" to={href({q:null})}>Clear search</Link>}</CollectionToolbar>
 <AppliedFilters filters={context}/><CollectionStatus pending={busy}>{data.error?"Results unavailable":`${data.items.length} profiles on this page`}</CollectionStatus>
 {data.error?<InlineError title="Talent unavailable" description={data.error}/>:<RecordList items={data.items} getKey={t=>t.id} label="Consented talent" pending={busy} empty={<EmptyState kind={data.query?"filtered":"no-permitted-work"} title={data.saved?"No visible shortlisted profiles":"No matching published work"} description="Private and withdrawn profiles never appear." action={data.query?<Link className="workspace-secondary" to={href({q:null})}>Clear search</Link>:undefined}/>} renderItem={t=><article className="career-row"><div className="career-row-main"><h2 className="career-row-name"><Link className="hyfe-pattern-textlink" to={"/recruit/talent/"+t.id+(params.size?"?"+params:"")}>{t.display_name}</Link></h2>{t.headline&&<p className="career-row-meta">{t.headline}</p>}<ul className="career-proof-list" aria-label="Published project evidence">{t.projects.slice(0,2).map((p,i)=><li key={p.event_id+"-"+i}><strong>{p.project_title}</strong><span className="career-row-meta">{p.event_title}</span></li>)}</ul>{t.skills.length>0&&<p className="career-skills mt-3">{t.skills.join(" · ")}</p>}</div><div className="career-record-status"><Status kind="neutral" label={t.contact_allowed?"Open to interview requests":"Discovery only"}/>{t.shortlisted&&<p className="career-row-meta mt-2"><Bookmark size={14} aria-hidden="true" className="inline"/> Shortlisted</p>}</div></article>}/>}
 {data.next_after&&<Link className="workspace-secondary" to={"/recruit/talent?"+new URLSearchParams({...Object.fromEntries(params),after:data.next_after}).toString()}>Next results <ArrowRight size={15} aria-hidden="true"/></Link>}
 </Stack>}</PageContainer>;
}
export const headers=()=>({"Cache-Control":"private, no-store"});
