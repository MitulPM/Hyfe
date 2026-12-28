import { requireAuth } from "../auth";
import { createClient } from "../db/supabase/server";
export interface WorkspaceEvent {id:string;title:string;slug:string;summary:string;mode:string;city:string;starts_at:string|null;ends_at:string|null;published_at:string|null;cancelled_at:string|null;owner_id:string;}
export interface WorkspaceTeam {id:string;name:string;event_id:string;events:WorkspaceEvent|null;}
export interface WorkspaceRegistration {id:string;event_id:string;status:string;events:WorkspaceEvent|null;}
export interface WorkspaceJudge {id:string;event_id:string;status:string;events:WorkspaceEvent|null;}
const eventFields="id,title,slug,summary,mode,city,starts_at,ends_at,published_at,cancelled_at,owner_id";
export async function getWorkspaceData(request:Request){
 const auth=await requireAuth(request);const user=auth.user!;const db=createClient(request);
 const results=await Promise.all([
 db.from("registrations").select(`id,event_id,status,events!registrations_event_id_fkey(${eventFields})`).eq("user_id",user.id).eq("status","registered").order("registered_at",{ascending:false}).limit(50),
 db.from("events").select(eventFields).eq("owner_id",user.id).order("created_at",{ascending:false}).limit(50),
 db.from("team_members").select(`team_id,teams!team_members_team_id_fkey(id,name,event_id,events(${eventFields}))`).eq("user_id",user.id).is("left_at",null).limit(50),
 db.from("judge_invitations").select(`id,event_id,status,events!judge_invitations_event_id_fkey(${eventFields})`).eq("invitee_id",user.id).order("created_at",{ascending:false}).limit(50),
 db.from("notifications").select("id,type,read_at,created_at").eq("user_id",user.id).is("read_at",null).limit(50)
 ]);
 const [registered,owned,members,judges,unread]=results;
 const grants=(auth.profile?.role_grants??[]) as {role:string;revoked_at:string|null}[];
 return {name:String(auth.profile?.display_name??"Participant"),roles:grants.filter(g=>g.revoked_at===null).map(g=>g.role),registered:(registered.data??[]) as unknown as WorkspaceRegistration[],owned:(owned.data??[]) as unknown as WorkspaceEvent[],teams:(members.data??[]).flatMap(m=>m.teams?[m.teams]:[]) as unknown as WorkspaceTeam[],judges:(judges.data??[]) as unknown as WorkspaceJudge[],unread:unread.error?null:unread.data?.length??0,errors:{events:!!registered.error,owned:!!owned.error,teams:!!members.error,judges:!!judges.error,notifications:!!unread.error}};
}
