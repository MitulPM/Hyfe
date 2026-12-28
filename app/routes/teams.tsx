import { Link, useLoaderData } from "react-router";
import { ArrowUpRight, UsersRound, Plus } from "lucide-react";
import { listMyTeams } from "../server/queries";
import { requireAuth, hasRole } from "../server/auth";
import { createClient } from "../server/db/supabase/server";
import { Heading, Notice } from "../components/workspace-ui";

export const loader=async({request}:{request:Request})=>{
 const auth=await requireAuth(request);const event=new URL(request.url).searchParams.get("event");
 if(event&&/^[0-9a-f-]{36}$/i.test(event)&&hasRole(auth.profile,"organizer")){
  const db=createClient(request);const owned=await db.from("events").select("id,title").eq("id",event).eq("owner_id",auth.user!.id).maybeSingle();
  if(owned.data){const {data,error}=await db.from("teams").select("id,name,event_id,archived_at,events!teams_event_id_fkey(title),team_members(user_id,left_at)").eq("event_id",event).is("archived_at",null).order("created_at");return {teams:data??[],error:error?.message??null,organized:owned.data.title,event};}
 }
 const {teams,error}=await listMyTeams(request);return {teams:event?teams.filter(t=>t.event_id===event):teams,error,organized:null,event};
};
export default function MyTeams(){
 const {teams,error,organized,event}=useLoaderData<typeof loader>();
 const rows=teams as unknown as {id:string;name:string;event_id:string;events?:{title:string};team_members?:{user_id:string;left_at?:string|null}[]}[];
 return <section className="dashboard"><Heading title={organized?"Event teams":"Your teams"} description={organized?`Teams working on ${organized}.`:"Find teammates and keep your build in motion."} action={!organized?<Link className="ButtonTrigger gap-2" to={`/teams/create${event?`?event=${event}`:""}`}><Plus size={17}/> Start a team</Link>:undefined}/>
 <div className="dash-panel">{error?<Notice title="Teams couldn’t load" description="Refresh the page to try again."/>:rows.length===0?<Notice title={organized?"No teams formed yet":"You haven’t joined a team yet"} description={organized?"Teams will appear as registered participants form them.":"Register for a published event and start a team, or accept an invitation."} href={organized?undefined:"/events"} label="Browse events" icon={UsersRound}/>:<div className="team-list">{rows.map(t=><Link to={`/teams/${t.id}`} className="team-list-row" key={t.id}><span><UsersRound size={23}/></span><div><strong>{t.name}</strong><small>{t.events?.title??"Event team"}</small></div><small>{t.team_members?`${t.team_members.filter(m=>!m.left_at).length} members`:"Roster unavailable"}</small><ArrowUpRight size={18}/></Link>)}</div>}</div></section>;
}
