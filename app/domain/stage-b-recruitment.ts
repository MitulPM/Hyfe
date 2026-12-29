import {z} from "zod";
const id=z.string().uuid();
export const talentPage=z.object({items:z.array(z.object({id,display_name:z.string(),headline:z.string().nullable(),skills:z.array(z.string()),shortlisted:z.boolean(),contact_allowed:z.boolean(),projects:z.array(z.object({event_id:id,event_title:z.string(),event_slug:z.string(),project_title:z.string(),published_at:z.string()}))})),next_after:id.nullable()});
export type Talent=z.infer<typeof talentPage>["items"][number];
export const interviewPage=z.object({items:z.array(z.object({id,version:z.number(),status:z.enum(["proposed","scheduled","declined","cancelled","completed"]),proposed_start:z.string(),proposed_end:z.string(),timezone:z.string(),message:z.string(),created_at:z.string(),counterpart:z.string(),candidate_id:id.nullable(),can_accept:z.boolean(),can_complete:z.boolean(),expired:z.boolean().optional(),conflict:z.boolean().optional(),outcome:z.string().nullable(),history:z.array(z.object({version:z.number(),from_status:z.string().nullable(),to_status:z.string(),changed_at:z.string(),action:z.string(),reason:z.string().nullable()}))})),next_after:id.nullable()});
export type Interview=z.infer<typeof interviewPage>["items"][number];
export function safeId(value:unknown){const p=id.safeParse(value);return p.success?p.data:null;}
export function safeQuery(value:string|null){return (value??"").trim().slice(0,100);}
export function requestIsSameSite(request:Request){const origin=request.headers.get("Origin");return origin===null?request.headers.get("Sec-Fetch-Site")!=="cross-site":origin===new URL(request.url).origin;}
export function mutationError(error:{code?:string;message:string}|null){if(!error)return null;return ["22023","23514","23505","40001","42501"].includes(error.code??"")&&!/permission denied/i.test(error.message)?error.message:"This action could not be completed. Reload and try again.";}

export const interviewViews=["all","attention","upcoming","waiting","history"] as const;
export type InterviewView=typeof interviewViews[number];
export type InterviewCursor={id:string;start:string};
const cursorSchema=z.object({id,start:z.string().refine(v=>/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(v)&&Number.isFinite(Date.parse(v)))});
const interviewCounts=z.object({all:z.number().int().nonnegative(),attention:z.number().int().nonnegative(),upcoming:z.number().int().nonnegative(),waiting:z.number().int().nonnegative(),history:z.number().int().nonnegative()});
export const interviewQueuePage=interviewPage.extend({next_after:cursorSchema.nullable(),counts:interviewCounts});
export type InterviewCounts=z.infer<typeof interviewCounts>;
export function parseInterviewQueue(p:URLSearchParams){
 const view=(interviewViews as readonly string[]).includes(p.get("view")??"")?p.get("view") as InterviewView:"all";
 const parsed=cursorSchema.safeParse({id:p.get("after"),start:p.get("start")});
 const focus=safeId(p.get("focus"));return {view,cursor:parsed.success&&!focus?parsed.data:null,focus};
}
export function interviewHref(base:"/app/interviews"|"/recruit/pipeline",view:InterviewView="all",cursor:InterviewCursor|null=null){
 const p=new URLSearchParams();if(view!=="all")p.set("view",view);if(cursor){p.set("start",cursor.start);p.set("after",cursor.id);}
 return base+(p.size?"?"+p:"");
}
export function interviewViewIncludes(i:Pick<Interview,"status"|"proposed_start"|"proposed_end">,view:InterviewView,participant:boolean,now:number){
 const expired=i.status==="proposed"&&Date.parse(i.proposed_start)<=now;
 if(view==="attention")return i.status==="proposed"&&(participant||expired)||!participant&&i.status==="scheduled"&&Date.parse(i.proposed_end)<=now;
 if(view==="upcoming")return i.status==="scheduled"&&Date.parse(i.proposed_end)>now;
 if(view==="waiting")return i.status==="proposed"&&!expired;
 if(view==="history")return ["declined","cancelled","completed"].includes(i.status);
 return true;
}
