import {createClient} from "../db/supabase/server";
import {talentPage,interviewQueuePage,parseInterviewQueue,mutationError,safeId,requestIsSameSite} from "../../domain/stage-b-recruitment";
import {z} from "zod";
import {getRelationshipCapabilities} from "./relationship-capabilities";
export async function recruitingEnabled(request:Request){return (await getRelationshipCapabilities(request)).recruiting;}
export async function loadTalent(request:Request,filters:{query?:string;event?:string|null;after?:string|null;saved?:boolean;candidate?:string|null}={}){
 const enabled=await recruitingEnabled(request);
 if(!enabled)return {enabled,items:[],next_after:null,error:null};
 const {data,error}=await createClient(request).rpc("list_recruiter_talent",{p_query:filters.query??"",p_event:filters.event??null,p_after:filters.after??null,p_limit:12,p_shortlisted:!!filters.saved,p_candidate:filters.candidate??null});
 const parsed=talentPage.safeParse(data);
 return {enabled,items:parsed.success?parsed.data.items:[],next_after:parsed.success?parsed.data.next_after:null,error:!error&&parsed.success?null:"Talent is temporarily unavailable."};
}
export async function loadInterviews(request:Request){
 const filters=parseInterviewQueue(new URL(request.url).searchParams);
 const {data,error}=await createClient(request).rpc("list_my_interview_queue",{p_filter:filters.view,p_after_start:filters.cursor?.start??null,p_after_id:filters.cursor?.id??null,p_request:filters.focus,p_limit:25});
 const parsed=interviewQueuePage.safeParse(data);
 return {items:parsed.success?parsed.data.items:[],counts:parsed.success?parsed.data.counts:null,next_after:parsed.success?parsed.data.next_after:null,error:!error&&parsed.success?null:"Interview history is temporarily unavailable.",focused:!!filters.focus,view:filters.view};
}
export async function changeInterview(request:Request){
 if(!requestIsSameSite(request))return {error:"Invalid request."};
 const f=await request.formData();
 const p=z.object({id:z.string().uuid(),version:z.coerce.number().int().positive(),intent:z.enum(["accept","decline","cancel","complete","block"]),reason:z.string().trim().max(500)}).safeParse({id:f.get("id"),version:f.get("version"),intent:f.get("intent"),reason:f.get("reason")??""});
 if(!p.success)return {error:"Invalid interview action."};
 if(p.data.intent==="block"){const {error}=await createClient(request).rpc("block_my_interview_counterpart",{p_request:p.data.id});return {error:mutationError(error),success:!error?"Account blocked. You may still cancel an outstanding interview.":undefined};}
 const {error}=await createClient(request).rpc("decide_my_interview",{p_request:p.data.id,p_version:p.data.version,p_action:p.data.intent,p_reason:p.data.reason});return {error:mutationError(error),success:!error?"Interview updated.":undefined};
}
