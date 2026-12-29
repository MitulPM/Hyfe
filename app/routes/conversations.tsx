import {MessageSquare,CircleAlert,ArrowLeft,ArrowRight} from "lucide-react";
import {Heading,Notice} from "../components/workspace-ui";
import {Link,useLoaderData} from "react-router";
import {requireAuth} from "../server/auth";
import {createClient} from "../server/db/supabase/server";
import {threadSummaries} from "../domain/conversation";
import {boundedPage} from "../domain/discovery";
import {useActiveRefresh} from "../components/use-active-refresh";
import {parseMode,modeHref} from "../domain/workspace-mode";
export async function loader({request}:{request:Request}){
 await requireAuth(request);const search=new URL(request.url).searchParams,page=boundedPage(search.get("page")),mode=parseMode(search.get("workspace"))??"participant";
 const {data,error}=await createClient(request).rpc("my_conversation_summaries",{p_page:page});const parsed=threadSummaries.safeParse(data);
 return {summary:parsed.success&&!error?parsed.data:null,page,mode};
}
export default function Conversations(){
 const {summary,page=1,mode="participant"}=useLoaderData<typeof loader>();
 useActiveRefresh(page===1);
 const rows=summary?.rows??[];
 const next=!!summary&&page*25<summary.total;
 return <section className="dashboard inbox-page"><Heading title="Messages" description="Conversations with your event organizers and teammates."/>
 {!summary?<Notice title="Messages unavailable" description="Refresh the page to try again." icon={CircleAlert}/>:!rows.length?<Notice title="No conversations yet" description="Conversations associated with your events or teams will appear here." href="/app/events" label="My events" icon={MessageSquare}/>:<ul className="inbox-list thread-list">{rows.map(c=><li key={c.id} className={c.unread?"is-unread":""}><Link className="thread-row-link" to={modeHref("/conversations/"+c.id,mode)} aria-label={c.team_name??c.event_title} aria-describedby={"thread-detail-"+c.id}><span className="inbox-icon"><MessageSquare size={21}/></span><div id={"thread-detail-"+c.id}><strong>{c.team_name??c.event_title}</strong>{c.team_name&&<p>{c.event_title}</p>}<p>{c.last_message??"No messages yet"}</p><span className="inbox-state">{c.read_only?"Read-only history":c.unread?"Unread":"Read"} · {new Date(c.activity_at).toLocaleDateString()}</span></div><ArrowRight className="thread-row-arrow" size={17} aria-hidden="true"/></Link></li>)}</ul>}
 {(page>1||next)&&<nav className="workspace-pager" aria-label="Conversation pages">{page>1?<Link className="workspace-secondary" to={modeHref("/conversations?page="+(page-1),mode)}><ArrowLeft size={16}/> Previous</Link>:<span/>}<span>Page {page}</span>{next?<Link className="workspace-secondary" to={modeHref("/conversations?page="+(page+1),mode)}>Next <ArrowRight size={16}/></Link>:<span/>}</nav>}
 </section>
}
