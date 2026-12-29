import {z} from "zod";
const id=z.string().uuid();
export const talentPage=z.object({items:z.array(z.object({id,display_name:z.string(),headline:z.string().nullable(),skills:z.array(z.string()),shortlisted:z.boolean(),contact_allowed:z.boolean(),projects:z.array(z.object({event_id:id,event_title:z.string(),event_slug:z.string(),project_title:z.string(),published_at:z.string()}))})),next_after:id.nullable()});
export type Talent=z.infer<typeof talentPage>["items"][number];
export const interviewPage=z.object({items:z.array(z.object({id,version:z.number(),status:z.enum(["proposed","scheduled","declined","cancelled","completed"]),proposed_start:z.string(),proposed_end:z.string(),timezone:z.string(),message:z.string(),created_at:z.string(),counterpart:z.string(),candidate_id:id.nullable(),can_accept:z.boolean(),can_complete:z.boolean(),outcome:z.string().nullable(),history:z.array(z.object({version:z.number(),from_status:z.string().nullable(),to_status:z.string(),changed_at:z.string(),action:z.string(),reason:z.string().nullable()}))})),next_after:id.nullable()});
export type Interview=z.infer<typeof interviewPage>["items"][number];
export function safeId(value:unknown){const p=id.safeParse(value);return p.success?p.data:null;}
export function safeQuery(value:string|null){return (value??"").trim().slice(0,100);}
export function requestIsSameSite(request:Request){const origin=request.headers.get("Origin");return origin===null?request.headers.get("Sec-Fetch-Site")!=="cross-site":origin===new URL(request.url).origin;}
export function mutationError(error:{code?:string;message:string}|null){if(!error)return null;return ["22023","23514","23505","40001","42501"].includes(error.code??"")&&!/permission denied/i.test(error.message)?error.message:"This action could not be completed. Reload and try again.";}
