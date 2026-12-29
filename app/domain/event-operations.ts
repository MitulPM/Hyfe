import {z} from "zod";
import {boundedPage} from "./discovery";
const n=z.number().int().nonnegative();
export const eventOperationsSchema=z.object({registrations_active:n,registrations_cancelled:n,participants_without_team:n,teams_active:n,projects_draft:n,projects_submitted:n,projects_withdrawn:n,updates:n});
export type EventOperations=z.infer<typeof eventOperationsSchema>;
export const rosterPageSize=25;
export const rosterSchema=z.object({total:n,rows:z.array(z.object({registration_id:z.string().uuid(),display_name:z.string(),status:z.enum(["registered","cancelled"]),registered_at:z.string(),team_id:z.string().uuid().nullable(),team_name:z.string().nullable()}))});
export type RosterPage=z.infer<typeof rosterSchema>;
export function parseRoster(p:URLSearchParams){const status=p.get("status");return {q:(p.get("q")??"").trim().slice(0,100),status:status==="registered"||status==="cancelled"||status==="without_team"?status:"all",page:boundedPage(p.get("page"))};}
export function rosterHref(event:string,f:ReturnType<typeof parseRoster>,page=f.page){const p=new URLSearchParams();if(f.q)p.set("q",f.q);if(f.status!=="all")p.set("status",f.status);if(page>1)p.set("page",String(page));return "/organize/events/"+event+"/people"+(p.size?"?"+p:"");}
export type ScopedFilters={q:string;status:string;page:number};
export function parseScopedFilters(p:URLSearchParams,statuses:readonly string[]):ScopedFilters{
 const raw=p.get("status");return {q:(p.get("q")??"").trim().slice(0,100),status:raw&&statuses.includes(raw)?raw:"all",page:boundedPage(p.get("page"))};
}
export function scopedListHref(path:"/teams"|"/submissions",event:string,filters:ScopedFilters,page=filters.page){
 const p=new URLSearchParams({event,workspace:"organizer"});
 if(filters.q)p.set("q",filters.q);if(filters.status!=="all")p.set("status",filters.status);if(page>1)p.set("page",String(page));
 return path+"?"+p.toString();
}

/** Current active registration coverage, not attendance or a conversion cohort.
 * Missing or inconsistent values are unknown; empty denominators are not 0%. */
export function teamCoverage(operations:EventOperations|null|undefined){
 if(!operations||operations.participants_without_team>operations.registrations_active)return null;
 const total=operations.registrations_active,inTeam=total-operations.participants_without_team;
 return {total,inTeam,withoutTeam:operations.participants_without_team,percent:total?Math.round(inTeam/total*100):null};
}
