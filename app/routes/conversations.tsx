import {MessageSquare,CircleAlert,ArrowLeft,ArrowRight} from "lucide-react";
import {Heading,Notice} from "../components/workspace-ui";
import {Link,useLoaderData} from "react-router";
import {requireAuth} from "../server/auth";
import {createClient} from "../server/db/supabase/server";
import {threadSummaries} from "../domain/conversation";
import {boundedPage} from "../domain/discovery";
import {useActiveRefresh} from "../components/use-active-refresh";
export async function loader({request}:{request:Request}){
 await requireAuth(request);const page=boundedPage(new URL(request.url).searchParams.get("page"));
 const {data,error}=await createClient(request).rpc("my_conversation_summaries",{p_page:page});const parsed=threadSummaries.safeParse(data);
 return {summary:parsed.success&&!error?parsed.data:null,page};
}
export default function Conversations(){
 const {summary,page=1}=useLoaderData<typeof loader>();
 useActiveRefresh(page===1);
 const rows=summary?.rows??[];
 const next=!!summary&&page*25<summary.total;
 return <section className="dashboard inbox-page"><Heading title="Messages" description="Conversations with your event organizers and teammates."/>
 {!summary?<Notice title="Messages unavailable" description="Refresh the page to try again." icon={CircleAlert}/>:!rows.length?<Notice title="No conversations yet" description="Conversations associated with your events or teams will appear here." href="/app/events" label="My events" icon={MessageSquare}/>:<ul className="inbox-list thread-list">{rows.map(c=><li key={c.id} className={c.unread?"is-unread":""}><span className="inbox-icon"><MessageSquare size={21}/></span><div><strong><Link to={"/conversations/"+c.id}>{c.team_name??c.event_title}</Link></strong>{c.team_name&&<p>{c.event_title}</p>}<p>{c.last_message??"No messages yet"}</p><span className="inbox-state">{c.read_only?"Read-only history":c.unread?"Unread":"Read"} · {new Date(c.activity_at).toLocaleDateString()}</span></div><Link className="workspace-secondary" to={"/conversations/"+c.id} aria-label={"Open "+(c.team_name??c.event_title)}><ArrowRight size={17}/></Link></li>)}</ul>}
 {(page>1||next)&&<nav className="workspace-pager" aria-label="Conversation pages">{page>1?<Link className="workspace-secondary" to={"?page="+(page-1)}><ArrowLeft size={16}/> Previous</Link>:<span/>}<span>Page {page}</span>{next?<Link className="workspace-secondary" to={"?page="+(page+1)}>Next <ArrowRight size={16}/></Link>:<span/>}</nav>}
 </section>
}
