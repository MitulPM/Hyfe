import {Form,Link,useLoaderData,useNavigation,type LoaderFunctionArgs} from "react-router";
import {Search,ArrowRight,Bookmark} from "lucide-react";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {Heading,Notice} from "../components/workspace-ui";
import {loadTalent} from "../server/queries/stage-b-recruitment";
import {safeId,safeQuery} from "../domain/stage-b-recruitment";
export async function loader({request}:LoaderFunctionArgs){
 await requireWorkspaceMode(request,"recruiter");
 const url=new URL(request.url);const query=safeQuery(url.searchParams.get("q")),saved=url.searchParams.get("saved")==="1",event=safeId(url.searchParams.get("event")),after=safeId(url.searchParams.get("after"));
 return {...await loadTalent(request,{query,saved,event,after}),query,saved,event};
}
export default function TalentDirectory(){
 const data=useLoaderData<typeof loader>();const busy=useNavigation().state!=="idle";
 const params=new URLSearchParams();if(data.query)params.set("q",data.query);if(data.saved)params.set("saved","1");if(data.event)params.set("event",data.event);
 return <main className="dashboard space-y-6"><Heading kicker="Recruitment" title={data.saved?"Shortlisted talent":"Find talent"} description="Discover consenting participants through their published hackathon work." action={<Link to="/recruit/pipeline" className="workspace-secondary">Interview pipeline <ArrowRight size={15}/></Link>}/>
 {!data.enabled?<Notice title="Recruiting isn't open yet" description="Your existing interview history remains available. No participant discovery is enabled."/>:<>
 <div className="flex flex-wrap items-center gap-3"><Link to="/recruit/talent" className={!data.saved?"ButtonTrigger":"workspace-secondary"}>All talent</Link><Link to="/recruit/talent?saved=1" className={data.saved?"ButtonTrigger":"workspace-secondary"}><Bookmark size={15}/> Shortlisted</Link></div>
 <Form className="settings-form dash-panel" method="get" action="/recruit/talent"><label htmlFor="talent-query">Search published work or skills</label><div className="flex flex-wrap gap-2"><input className="min-w-0 flex-1" id="talent-query" name="q" maxLength={100} defaultValue={data.query} placeholder="Search by name, skill or hackathon"/>{data.saved&&<input type="hidden" name="saved" value="1"/>}{data.event&&<input type="hidden" name="event" value={data.event}/>}<button className="ButtonTrigger" disabled={busy}><Search size={16}/> Search</button></div>{data.query&&<Link to={data.saved?"/recruit/talent?saved=1":"/recruit/talent"}>Clear search</Link>}</Form>
 {data.error?<Notice title="Talent unavailable" description={data.error}/>:!data.items.length?<Notice title={data.saved?"No visible shortlisted profiles":"No matching published work"} description="Participants choose whether their work is visible. Private and withdrawn profiles never appear."/>:<div className="grid gap-4 md:grid-cols-2">{data.items.map(t=><article className="dash-panel min-w-0" key={t.id}><div className="flex flex-wrap justify-between gap-2 items-start"><h2><Link to={"/recruit/talent/"+t.id}>{t.display_name}</Link></h2><span className="settings-caption">{t.contact_allowed?"Open to interview requests":"Discovery only"}</span></div>{t.headline&&<p className="break-words">{t.headline}</p>}{t.skills.length>0&&<div className="flex flex-wrap gap-2 my-3">{t.skills.map(s=><span key={s} className="workspace-secondary">{s}</span>)}</div>}<div className="border-t border-border my-3 pt-3"><p className="settings-caption">Published project evidence</p>{t.projects.slice(0,2).map((p,i)=><p key={p.event_id+"-"+i} className="break-words">{p.project_title} · {p.event_title}</p>)}</div><Link className="workspace-secondary" to={"/recruit/talent/"+t.id}>View profile <ArrowRight size={15}/></Link></article>)}</div>}
 {data.next_after&&<Link className="workspace-secondary" to={"/recruit/talent?"+new URLSearchParams({...Object.fromEntries(params),after:data.next_after}).toString()}>Next results <ArrowRight size={15}/></Link>}
 </>}</main>
}

export const headers=()=>({"Cache-Control":"private, no-store"});
