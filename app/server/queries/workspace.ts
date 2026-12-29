import { requireAuth } from "../auth";
import { createClient } from "../db/supabase/server";
export interface WorkspaceEvent {id:string;title:string;slug:string;summary:string;mode:string;city:string;timezone?:string;starts_at:string|null;ends_at:string|null;registration_opens_at?:string|null;registration_closes_at?:string|null;submission_deadline?:string|null;judging_enabled?:boolean;published_at:string|null;cancelled_at:string|null;owner_id:string;}
export interface WorkspaceTeam {id:string;name:string;event_id:string;events:WorkspaceEvent|null;}
export interface WorkspaceRegistration {id:string;event_id:string;status:string;events:WorkspaceEvent|null;}
export interface WorkspaceJudge {id:string;event_id:string;status:string;events:WorkspaceEvent|null;}
const eventFields="id,title,slug,summary,mode,city,timezone,starts_at,ends_at,registration_opens_at,registration_closes_at,submission_deadline,judging_enabled,published_at,cancelled_at,owner_id";
export type WorkspaceSlice="events"|"owned"|"teams"|"judges"|"notifications";
const allSlices:WorkspaceSlice[]=["events","owned","teams","judges","notifications"];
export async function getWorkspaceData(request:Request,slices:readonly WorkspaceSlice[]=allSlices){
 const auth=await requireAuth(request);const user=auth.user!;const db=createClient(request);
 const grants=(auth.profile?.role_grants??[]) as {role:string;revoked_at:string|null}[];
 const roles=grants.filter(g=>g.revoked_at===null).map(g=>g.role);
 const wants=(s:WorkspaceSlice)=>slices.includes(s);const skipped={data:[],error:null,count:null};
 const results=await Promise.all([
 wants("events")?db.from("registrations").select(`id,event_id,status,events!registrations_event_id_fkey(${eventFields})`).eq("user_id",user.id).eq("status","registered").order("registered_at",{ascending:false}).limit(50):skipped,
 wants("owned")&&roles.includes("organizer")?db.from("events").select(eventFields).eq("owner_id",user.id).order("created_at",{ascending:false}).limit(50):skipped,
 wants("teams")?db.from("team_members").select(`team_id,teams!team_members_team_id_fkey(id,name,event_id,events(${eventFields}))`).eq("user_id",user.id).is("left_at",null).limit(50):skipped,
 wants("judges")?db.from("event_judge_assignments").select(`id,event_id,status,events!event_judge_assignments_event_id_fkey(${eventFields})`).eq("judge_id",user.id).order("created_at",{ascending:false}).limit(50):skipped,
 wants("notifications")?db.from("notifications").select("id",{count:"exact",head:true}).eq("user_id",user.id).is("read_at",null):skipped
 ]);
 const [registered,owned,members,judges,unread]=results;
 return {now:Date.now(),name:String(auth.profile?.display_name??"Participant"),roles,registered:(registered.data??[]) as unknown as WorkspaceRegistration[],owned:(owned.data??[]) as unknown as WorkspaceEvent[],teams:(members.data??[]).flatMap(m=>m.teams?[m.teams]:[]) as unknown as WorkspaceTeam[],judges:(judges.data??[]) as unknown as WorkspaceJudge[],unread:!wants("notifications")||unread.error?null:unread.count??0,errors:{events:!!registered.error,owned:!!owned.error,teams:!!members.error,judges:!!judges.error,notifications:!!unread.error}};
}
