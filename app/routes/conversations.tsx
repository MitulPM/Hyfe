import {MessageSquare,ArrowLeft,ArrowRight} from "lucide-react";
import {PageContainer,PageHeader,DateTime} from "../components/patterns";
import {EmptyState,InlineError} from "../components/ui/feedback";
import {InboxNavigation} from "../components/inbox-navigation";
import "../styles-carbon-account.css";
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
 return <PageContainer className="carbon-account carbon-inbox inbox-page" measure="reading"><PageHeader title="Messages" description={mode==="participant"?"Messages with your event organizers and teammates.":"Your authorized event conversations."}/><InboxNavigation active="messages"/>
 {!summary?<InlineError title="Messages unavailable" description="Refresh to try again."/>:!rows.length?<EmptyState kind={page>1?"exhausted":"new"} title={page>1?"No older conversations":"No conversations yet"} description="Conversations associated with your events or teams appear here." action={<Link to={mode==="participant"?"/app/events":mode==="organizer"?"/organize/events":modeHref("/events",mode)} className="workspace-secondary">{mode==="participant"||mode==="organizer"?"My events":"Discover events"}</Link>}/>:<ul className="inbox-list thread-list carbon-account-rows">{rows.map(c=><li key={c.id} className={c.unread?"is-unread":""}><Link className="thread-row-link" to={modeHref("/conversations/"+c.id,mode)} aria-label={c.team_name??c.event_title} aria-describedby={"thread-detail-"+c.id}><span className="inbox-icon"><MessageSquare size={21}/></span><div id={"thread-detail-"+c.id}><strong>{c.team_name??c.event_title}</strong>{c.team_name&&<p>{c.event_title}</p>}<p>{c.last_message??"No messages yet"}</p><span className="inbox-state">{c.read_only?"Read-only history":c.unread?"Unread":"Read"} · <DateTime value={c.activity_at} zone="UTC"/></span></div><ArrowRight className="thread-row-arrow" size={17} aria-hidden="true"/></Link></li>)}</ul>}
 {(page>1||next)&&<nav className="workspace-pager" aria-label="Conversation pages">{page>1?<Link className="workspace-secondary" to={modeHref("/conversations?page="+(page-1),mode)}><ArrowLeft size={16}/> Previous</Link>:<span/>}<span>Page {page}</span>{next?<Link className="workspace-secondary" to={modeHref("/conversations?page="+(page+1),mode)}>Next <ArrowRight size={16}/></Link>:<span/>}</nav>}
 </PageContainer>
}
