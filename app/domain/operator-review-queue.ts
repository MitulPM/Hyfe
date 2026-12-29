import {z} from "zod";

export const requestStates=["all","pending","approved","denied","revoked"] as const;
export const requestRoles=["all","organizer","recruiter","sponsor"] as const;
export const queuePageSize=25;
const role=z.enum(["organizer","recruiter","sponsor"]);
const state=z.enum(["pending","approved","denied","revoked"]);
const instant=z.iso.datetime({offset:true});
const cursorSchema=z.object({rank:z.enum(["0","1"]).transform(Number),at:instant,user:z.uuid(),role});
export type QueueCursor=z.infer<typeof cursorSchema>;
export type QueueFilters={state:typeof requestStates[number];role:typeof requestRoles[number];cursor:QueueCursor|null};
const legacy=z.object({user_id:z.uuid(),requested_role:role,requested_at:instant,state,reviewed_at:instant.nullable(),display_name:z.string(),identity_kind:z.string()});
export const queueRowSchema=legacy.extend({queue_rank:z.number().int().min(0).max(1),last_decision:z.enum(["approved","denied","revoked"]).nullable(),last_reason:z.string().nullable(),last_decided_at:instant.nullable()});
export type QueueRow=z.infer<typeof queueRowSchema>;
export function queueFilters(params:URLSearchParams):QueueFilters{
 const parsed=cursorSchema.safeParse({rank:params.get("after_rank"),at:params.get("after_at"),user:params.get("after_user"),role:params.get("after_role")});
 return {state:z.enum(requestStates).catch("all").parse(params.get("state")),role:z.enum(requestRoles).catch("all").parse(params.get("role")),cursor:parsed.success?parsed.data:null};
}
export function queueHref(filters:QueueFilters,cursor:QueueCursor|null=null){
 const params=new URLSearchParams();if(filters.state!=="all")params.set("state",filters.state);if(filters.role!=="all")params.set("role",filters.role);
 if(cursor){params.set("after_rank",String(cursor.rank));params.set("after_at",cursor.at);params.set("after_user",cursor.user);params.set("after_role",cursor.role);}
 return "/app/settings/approvals"+(params.size?"?"+params:"")+"#access-requests";
}
export function queuePage(rows:QueueRow[]){const items=rows.slice(0,queuePageSize),last=items.at(-1);return {items,next:rows.length>queuePageSize&&last?{rank:last.queue_rank,at:last.requested_at,user:last.user_id,role:last.requested_role}:null};}
export function legacyQueue(data:unknown,filters:QueueFilters){const result=z.array(legacy).safeParse(data??[]);if(!result.success)return null;
 return result.data.filter(r=>(filters.state==="all"||r.state===filters.state)&&(filters.role==="all"||r.requested_role===filters.role)).map(r=>({...r,queue_rank:r.state==="pending"?0:1,last_decision:null,last_reason:null,last_decided_at:null})).sort((a,b)=>a.queue_rank-b.queue_rank||Date.parse(a.requested_at)-Date.parse(b.requested_at)||a.user_id.localeCompare(b.user_id)||a.requested_role.localeCompare(b.requested_role));
}
export function missingQueueRpc(error:{code?:string}|null){return error?.code==="PGRST202"||error?.code==="42883";}
export type ReleaseStatus="open"|"closed"|"schema-missing"|"unavailable";
export function relationshipReleaseStatus(data:unknown,error:{code?:string}|null):{recruiting:ReleaseStatus;sponsorship:ReleaseStatus}{
 if(error){const status=error.code==="PGRST205"||error.code==="42P01"?"schema-missing":"unavailable";return {recruiting:status,sponsorship:status};}
 const parsed=z.object({recruiting_enabled:z.boolean(),sponsorship_enabled:z.boolean()}).safeParse(data);
 if(!parsed.success)return {recruiting:"unavailable",sponsorship:"unavailable"};
 return {recruiting:parsed.data.recruiting_enabled?"open":"closed",sponsorship:parsed.data.sponsorship_enabled?"open":"closed"};
}
