import {z} from "zod";
const snapshot=z.object({id:z.string().uuid(),event_id:z.string().uuid(),team_id:z.string().uuid(),version:z.number().int().positive(),title:z.string(),description:z.string().nullable().optional(),repo_url:z.string().nullable().optional(),demo_url:z.string().nullable().optional(),status:z.enum(["draft","submitted","withdrawn"])});
export function historicalProject(value:unknown,scope:{id:string;event_id:string;team_id:string},version:number){
 const parsed=snapshot.safeParse(value);
 return parsed.success&&parsed.data.id===scope.id&&parsed.data.event_id===scope.event_id&&parsed.data.team_id===scope.team_id&&parsed.data.version===version?parsed.data:null;
}
export function safeProjectLink(value?:string|null){
 if(!value)return null;
 try{const u=new URL(value);return u.protocol==="https:"||u.protocol==="http:"?u.href:null;}catch{return null;}
}
