import {z} from "zod";
import {boundedPage} from "./discovery";
export type InviteView="incoming"|"sent"|"history";
const uuid=z.string().uuid();
export const inviteStatus=z.enum(["pending","accepted","declined","expired","revoked","superseded"]);
export const inviteInboxSchema=z.object({total:z.number().int().nonnegative(),rows:z.array(z.object({id:uuid,event_id:uuid,team_id:uuid,team_name:z.string(),event_title:z.string(),direction:z.enum(["received","sent","team"]),counterpart:z.string(),stored_status:inviteStatus,status:inviteStatus,version:z.number().int().positive(),created_at:z.string(),decided_at:z.string().nullable(),may_withdraw:z.boolean()}))});
export type InviteInbox=z.infer<typeof inviteInboxSchema>;
export function parseInviteView(params:URLSearchParams){const raw=params.get("view"),team=uuid.safeParse(params.get("team"));return {view:(raw==="sent"||raw==="history"?raw:"incoming") as InviteView,page:boundedPage(params.get("page")),team:team.success?team.data:null};}
export function inviteHref(view:InviteView,page=1,team:string|null=null){const p=new URLSearchParams();if(view!=="incoming")p.set("view",view);if(page>1)p.set("page",String(page));if(team)p.set("team",team);return "/invites"+(p.size?"?"+p:"");}
export function inviteStatusLabel(status:z.infer<typeof inviteStatus>,direction:"received"|"sent"|"team"){return status==="pending"?direction==="received"?"Awaiting your response":"Awaiting participant response":status==="revoked"?"Withdrawn":({accepted:"Accepted",declined:"Declined",expired:"Expired",superseded:"Joined another team"})[status];}
