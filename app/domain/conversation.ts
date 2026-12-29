import {z} from "zod";
const uuid=z.string().uuid(),date=z.string();
export const threadMessage=z.object({id:uuid,conversation_id:uuid,sender_id:uuid,body:z.string(),created_at:date,display_name:z.string()});
export const threadPage=z.object({messages:z.array(threadMessage),older:uuid.nullable(),last_read_message_id:uuid.nullable(),read_only:z.boolean(),team_name:z.string().nullable(),event_title:z.string()});
export const threadSummaries=z.object({total:z.number().int().nonnegative(),rows:z.array(z.object({id:uuid,event_id:uuid,type:z.string(),created_at:date,event_title:z.string(),team_name:z.string().nullable(),last_message:z.string().nullable(),last_message_at:date.nullable(),activity_at:date,read_only:z.boolean(),unread:z.boolean()}))});
export function historyHref(id:string,before:string|null){return "/conversations/"+id+(before?"?before="+encodeURIComponent(before):"");}
