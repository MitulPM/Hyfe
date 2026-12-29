import {Bell,ArrowLeft,ArrowRight,CircleAlert,CheckCheck} from "lucide-react";
import {Heading,Notice} from "../components/workspace-ui";
import {redirect,Link,useActionData,useLoaderData,Form,useNavigation,type ActionFunctionArgs} from "react-router";
import {listMyNotifications} from "../server/queries";
import {requireAuth} from "../server/auth";
import {createClient} from "../server/db/supabase/server";
import {parseNotifications,inboxHref,notificationDestination} from "../domain/notifications";
import {z} from "zod";
import {modeHref} from "../domain/workspace-mode";
import {useActiveRefresh} from "../components/use-active-refresh";
export async function loader({request}:{request:Request}){
 await requireAuth(request);
 const opts=parseNotifications(new URL(request.url).searchParams);
 return {...await listMyNotifications(request,{page:opts.page,unread:opts.filter==="unread"}),...opts};
}
export async function action({request}:ActionFunctionArgs){
 await requireAuth(request);
 const form=await request.formData(),opts=parseNotifications(new URL(request.url).searchParams);
 const ids=z.array(z.string().uuid()).min(1).max(50).refine(v=>new Set(v).size===v.length).safeParse(form.getAll("notification_id"));
 if(!ids.success||form.get("action")!=="mark_read")return Response.json({error:"Choose valid notifications."},{status:400});
 const {error}=await createClient(request).rpc("acknowledge_my_notifications",{p_ids:ids.data});
 if(error)return Response.json({error:error.message},{status:400});
 // If acknowledging the visible unread page empties it, reload page one.
 return redirect(inboxHref(opts.filter,opts.filter==="unread"?1:opts.page,opts.workspace));
}
type InboxRow={id:string;type:string;resource_type:string;resource_id:string;created_at:string;read_at:string|null;update?:{id:string;event_id:string;title:string}|null;project?:{id:string;title:string}|null;event?:{id:string;title:string}|null};
export default function Notifications(){
 const d=useLoaderData<typeof loader>();const {filter="all",page=1,workspace=null,notifications=[],error,hasNext=false}=d;
 useActiveRefresh(page===1);
 const actionData=useActionData() as {error?:string}|undefined,pending=useNavigation().state!=="idle",visible=notifications as InboxRow[],unseen=visible.filter(n=>!n.read_at);
 return <section className="dashboard inbox-page"><Heading title="Notifications" description="Updates from your events, teams and opportunities." action={unseen.length>0?<Form method="post">{unseen.map(n=><input key={n.id} type="hidden" name="notification_id" value={n.id}/>)}<button className="workspace-secondary inline-flex items-center gap-2" name="action" value="mark_read" disabled={pending}><CheckCheck size={17}/> Mark shown as read</button></Form>:undefined}/>
 {actionData?.error&&<p role="alert" className="settings-error">{actionData.error}</p>}
 <div className="inbox-tabs" aria-label="Filter notifications"><Link aria-current={filter==="all"?"page":undefined} to={inboxHref("all",1,workspace)}>All</Link><Link aria-current={filter==="unread"?"page":undefined} to={inboxHref("unread",1,workspace)}>Unread</Link></div>
 {error?<Notice title="Notifications unavailable" description="Refresh the page to try again." icon={CircleAlert}/>:!visible.length?<Notice title={page>1?"No more notifications":filter==="unread"?"You’re all caught up":"No notifications yet"} description={page>1?"Return to your previous results.":filter==="unread"?"There are no unread updates.":"New updates will appear here."} icon={Bell}/>:<ul className="inbox-list">{visible.map(n=>{const link=notificationDestination(n,workspace);return <li key={n.id} className={n.read_at?"":"is-unread"}><span className="inbox-icon"><Bell size={20}/></span><div><strong>{link.href?<Link to={workspace&&n.resource_type==="submission"?modeHref(link.href,workspace):link.href}>{link.label}</Link>:link.label}</strong><p>{new Date(n.created_at).toLocaleString()}</p><span className="inbox-state">{n.read_at?"Read":"Unread"}</span></div>{!n.read_at&&<Form method="post"><input type="hidden" name="notification_id" value={n.id}/><button className="workspace-secondary" name="action" value="mark_read" disabled={pending} aria-label={"Mark "+link.label+" as read"}>Mark as read</button></Form>}</li>})}</ul>}
 {(page>1||hasNext)&&<nav className="workspace-pager" aria-label="Notification pages">{page>1?<Link className="workspace-secondary" to={inboxHref(filter,page-1,workspace)}><ArrowLeft size={16}/> Previous</Link>:<span/>}<span>Page {page}</span>{hasNext&&page<500?<Link className="workspace-secondary" to={inboxHref(filter,page+1,workspace)}>Next <ArrowRight size={16}/></Link>:<span/>}</nav>}
 </section>
}
