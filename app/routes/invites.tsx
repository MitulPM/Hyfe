import "../styles-carbon-execution.css";
import {InboxNavigation} from "../components/inbox-navigation";
import {PageHeader, DateTime} from "../components/patterns";
import {Mail, UsersRound, ArrowRight, ArrowLeft, CircleAlert} from "lucide-react";
import {Notice} from "../components/workspace-ui";
import {redirect, Link, useLoaderData, useActionData, useNavigation, Form, type ActionFunctionArgs} from "react-router";
import {requireAuth} from "../server/auth";
import {createClient} from "../server/db/supabase/server";
import {inviteInboxSchema, parseInviteView, inviteHref, inviteStatusLabel, inviteStatus} from "../domain/team-invitations";
import {z} from "zod";
const decision=z.object({status:inviteStatus,version:z.number().int().positive(),team_id:z.string().uuid().nullable()});
export async function loader({request}:{request:Request}){
 await requireAuth(request);
 const search=new URL(request.url).searchParams,filter=parseInviteView(search),candidate=z.string().uuid().safeParse(search.get("invite"));
 const focused=candidate.success?candidate.data:null,db=createClient(request);
 const {data,error}=focused?await db.rpc("my_team_invitation_focus",{p_invite:focused}):await db.rpc("my_team_invitation_inbox",{p_view:filter.view,p_page:filter.page,p_team:filter.team});
 const parsed=inviteInboxSchema.safeParse(data);
 return {inbox:parsed.success&&!error?parsed.data:null,filter,focused};
}
export async function action({request}:ActionFunctionArgs){
 await requireAuth(request);
 const f=z.object({invite_id:z.string().uuid(),version:z.coerce.number().int().positive(),action:z.enum(["accept","decline","withdraw","dismiss"])}).safeParse(Object.fromEntries(await request.formData()));
 if(!f.success)return Response.json({error:"Invitation unavailable."},{status:400});
 const {data,error}=await createClient(request).rpc("decide_my_team_invite",{p_invite:f.data.invite_id,p_version:f.data.version,p_action:f.data.action});
 if(error)return Response.json({error:error.message},{status:error.code==="40001"?409:400});
 const result=decision.safeParse(data);
 if(!result.success)return Response.json({error:"Invitation status could not be verified."},{status:503});
 if(result.data.status==="accepted"&&result.data.team_id)return redirect("/teams/"+result.data.team_id);
 const filter=parseInviteView(new URL(request.url).searchParams);
 return redirect(inviteHref("history",1,filter.team));
}
export default function MyInvites(){
 const {inbox,filter,focused}=useLoaderData<typeof loader>(),action=useActionData() as {error?:string}|undefined,pending=useNavigation().state!=="idle";
 const rows=inbox?.rows??[],next=!focused&&!!inbox&&filter.page*25<inbox.total;
 return <section className="dashboard carbon-execution inbox-page"><PageHeader title={focused?"Team invitation":"Invitations"} description={focused?undefined:"Team invitations and their recorded decisions."} actions={<Link to="/app/judging" className="workspace-secondary">Judging invitations <ArrowRight size={15}/></Link>}/><InboxNavigation active="invitations"/>
 <div className="inbox-tabs" aria-label="Invitation view">{(["incoming","sent","history"] as const).map(v=><Link key={v} to={inviteHref(v,1,filter.team)} aria-current={!focused&&filter.view===v?"page":undefined}>{v[0].toUpperCase()+v.slice(1)}</Link>)}{focused&&<Link to="/invites">All invitations</Link>}{filter.team&&<Link to={inviteHref(filter.view)}>All teams</Link>}</div>
 {action?.error&&<p role="alert" className="settings-error">{action.error}</p>}
 {!inbox?<Notice title="Invitations unavailable" description="Refresh the page to try again." icon={CircleAlert}/>:!rows.length?<Notice title={focused?"Invitation unavailable":filter.view==="incoming"?"No pending team invitations":filter.view==="sent"?"No pending invitations sent":"No invitation history yet"} description={focused?"It may no longer be accessible.":filter.view==="incoming"?"New invitations will appear here.":filter.view==="sent"?"Invite an eligible participant from your team.":"Accepted, declined, withdrawn and expired invitations appear here."} href={filter.view==="incoming"?"/events":undefined} label="Discover events" icon={Mail}/>:<ul className="inbox-list carbon-execution-invites">{rows.map(i=><li key={i.id}><span className="inbox-icon"><UsersRound size={21}/></span><div><strong>{i.team_name}</strong><p>{i.event_title} · {i.direction==="received"?"From ":"To "}{i.counterpart}</p><span className="invite-state" data-status={i.status}>{inviteStatusLabel(i.status,i.direction)}</span><p>{i.decided_at?"Decision recorded ":"Invited "}<DateTime value={i.decided_at??i.created_at} withTime={false}/></p></div>
 {i.status==="pending"&&(i.direction==="received"||i.may_withdraw)?<Form method="post" className="inbox-invite-actions"><input type="hidden" name="invite_id" value={i.id}/><input type="hidden" name="version" value={i.version}/>{i.direction==="received"?<><button type="submit" className="ButtonTrigger" name="action" value="accept" disabled={pending}>Accept</button><button type="submit" className="workspace-secondary" data-carbon-press="off" name="action" value="decline" disabled={pending}>Decline</button></>:<button className="workspace-secondary" data-carbon-press="off" name="action" value="withdraw" disabled={pending}>Withdraw invitation</button>}</Form>:i.stored_status==="pending"&&(i.direction==="received"||i.may_withdraw)?<Form method="post"><input type="hidden" name="invite_id" value={i.id}/><input type="hidden" name="version" value={i.version}/><button name="action" value="dismiss" className="workspace-secondary" disabled={pending}>Acknowledge {i.status}</button></Form>:null}</li>)}</ul>}
 {(!focused&&(filter.page>1||next))&&<nav aria-label="Invitation pages" className="workspace-pager">{filter.page>1?<Link className="workspace-secondary" to={inviteHref(filter.view,filter.page-1,filter.team)}><ArrowLeft size={16}/> Previous</Link>:<span/>}<span>Page {filter.page}</span>{next&&filter.page<500?<Link className="workspace-secondary" to={inviteHref(filter.view,filter.page+1,filter.team)}>Next <ArrowRight size={16}/></Link>:<span/>}</nav>}
 </section>;
}
