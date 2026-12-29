import {createClient} from "./db/supabase/server";
import {requireWorkspaceMode} from "./auth/workspace";
import {uuid} from "../domain/stage-b-sponsor";
export const headers=()=>({"Cache-Control":"private, no-store"});
export async function sponsorDb(request:Request,mode:"sponsor"|"organizer"){
 await requireWorkspaceMode(request,mode);return createClient(request);
}
export function id(value:unknown){const parsed=uuid.safeParse(value);if(!parsed.success)throw new Response("Not found",{status:404,headers:headers()});return parsed.data;}
export function mutation(request:Request){const origin=request.headers.get("Origin");if(origin!==new URL(request.url).origin)throw new Response("Forbidden",{status:403});}
export const failure=(message:string,status=400)=>Response.json({error:message},{status,headers:headers()});
export const unavailable=()=>new Response("Sponsorship unavailable",{status:404,headers:headers()});
export function safeError(error:{message:string;code?:string}|null){if(!error)return "";return ["42501","23514","40001"].includes(error.code??"")?error.message:"Could not complete this request. Please try again.";}
export async function scopedRoom(request:Request,interest:unknown,event:unknown,mode:"organizer"|"sponsor",cursor?:{before:string;beforeId:string}){
 const db=await sponsorDb(request,mode);
 const rid=id(interest);
 const {data,error}=await db.rpc("my_sponsorship_room",{p_interest:rid,...(cursor?{p_before:cursor.before,p_before_id:cursor.beforeId}:{})});
 const room=data as import("../domain/stage-b-sponsor").Room|null;
 if(error||!room||room.direction!==mode||(event&&room.interest.event_id!==id(event)))throw unavailable();
 return {db,room};
}
