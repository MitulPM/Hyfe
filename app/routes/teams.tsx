import "../styles-carbon-execution.css";
import {PageHeader} from "../components/patterns";
import {Link, useLoaderData} from "react-router";
import {ArrowUpRight, UsersRound, Plus} from "lucide-react";
import {listMyTeams} from "../server/queries";
import {requireAuth, hasRole} from "../server/auth";
import {createClient} from "../server/db/supabase/server";
import {parseScopedFilters, rosterPageSize} from "../domain/event-operations";
import {literalLike} from "../domain/discovery";
import {ScopedListFilters, ScopedListPager} from "../components/scoped-list-controls";
import {EventNavigation} from "../components/event-navigation";
import {Notice} from "../components/workspace-ui";

export const loader=async({request}:{request:Request})=>{
 const auth=await requireAuth(request);const url=new URL(request.url),event=url.searchParams.get("event"),ownerIntent=url.searchParams.get("workspace")==="organizer";
 if(event&&/^[0-9a-f-]{36}$/i.test(event)&&hasRole(auth.profile,"organizer")){
  const db=createClient(request);const owned=await db.from("events").select("id,title,judging_enabled").eq("id",event).eq("owner_id",auth.user!.id).maybeSingle();
  if(owned.data){
   const filters=parseScopedFilters(url.searchParams,["active","archived"]),offset=(filters.page-1)*rosterPageSize;
   let query=db.from("teams").select("id,name,event_id,archived_at,events!teams_event_id_fkey(title),team_members(user_id,left_at)").eq("event_id",event);
   if(filters.q)query=query.ilike("name",literalLike(filters.q));
   if(filters.status==="active")query=query.is("archived_at",null);
   if(filters.status==="archived")query=query.not("archived_at","is",null);
   const {data,error}=await query.order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+rosterPageSize);
   return {teams:(data??[]).slice(0,rosterPageSize),hasNext:(data??[]).length>rosterPageSize,filters,error:error?.message??null,organized:owned.data.title,event,judging:owned.data.judging_enabled};
  }
 }
 if(event&&ownerIntent)throw new Response("Event unavailable",{status:404});
 const {teams,error}=await listMyTeams(request);return {teams:event?teams.filter(t=>t.event_id===event):teams,error,organized:null,event,judging:false,filters:null,hasNext:false};
};
export default function MyTeams(){
 const {teams,error,organized,event,judging,filters,hasNext}=useLoaderData<typeof loader>();
 const rows=teams as unknown as {id:string;name:string;event_id:string;archived_at?:string|null;events?:{title:string};team_members?:{user_id:string;left_at?:string|null}[]}[];
 return <section className="dashboard carbon-execution">{event&&<EventNavigation eventId={event} owner={!!organized} judging={judging} active="teams"/>}<PageHeader title={organized?"Event teams":"Your teams"} context={organized??undefined} description={organized?undefined:"Your active teams and retained history."} actions={!organized?<Link className="ButtonTrigger gap-2" to={`/teams/create${event?`?event=${event}`:""}`}><Plus size={17}/> Start a team</Link>:undefined}/>
 {organized&&event&&filters&&<ScopedListFilters path="/teams" event={event} filters={filters} queryLabel="Find team" statuses={[{value:"all",label:"All teams"},{value:"active",label:"Active"},{value:"archived",label:"Archived"}]}/>}
 <div className="carbon-execution-list">{error?<Notice title="Teams couldn’t load" description="Refresh the page to try again."/>:rows.length===0?<Notice title={organized?(filters?.q||filters?.status!=="all"?"No matching teams":"No teams formed yet"):"You haven’t joined a team yet"} description={organized?(filters?.q||filters?.status!=="all"?"Change the applied filters to see other teams.":"Teams appear as participants form them."):"Register for a published event and start a team, or accept an invitation."} href={organized?undefined:"/events"} label="Browse events" icon={UsersRound}/>:<div className="team-list">{rows.map(t=><Link to={`/teams/${t.id}${organized?"?workspace=organizer":""}`} className="team-list-row carbon-execution-row" key={t.id}><span><UsersRound size={23}/></span><div><strong>{t.name}</strong><small>{organized?(t.archived_at?"Archived · history retained":"Active"):t.events?.title??"Event team"}</small></div><small>{t.team_members?`${t.team_members.filter(m=>!m.left_at).length} members`:"Roster unavailable"}</small><ArrowUpRight size={18}/></Link>)}</div>}</div>{organized&&event&&filters&&<ScopedListPager path="/teams" event={event} filters={filters} hasNext={hasNext}/>}</section>;
}
