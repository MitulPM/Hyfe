import {z} from "zod";
import type {createClient} from "../db/supabase/server";
import {legacyQueue,missingQueueRpc,queuePage,queuePageSize,queueRowSchema,type QueueFilters,type QueueRow,type QueueCursor} from "../../domain/operator-review-queue";
export async function loadOperatorQueue(db:ReturnType<typeof createClient>,filters:QueueFilters):Promise<{items:QueueRow[];next:QueueCursor|null;legacy:boolean;error:boolean}>{
 const result=await db.rpc("list_workspace_access_page",{p_state:filters.state,p_role:filters.role,p_after_rank:filters.cursor?.rank??null,p_after_at:filters.cursor?.at??null,p_after_user:filters.cursor?.user??null,p_after_role:filters.cursor?.role??null,p_limit:queuePageSize+1});
 if(missingQueueRpc(result.error)){
  // Hosted schema can lag source releases. Preserve the ordinary operator-only
  // projection, disclose its limit and never pretend this is complete history.
  const old=await db.rpc("list_workspace_access_requests");const items=old.error?null:legacyQueue(old.data,filters);
  return {items:items??[],next:null,legacy:true,error:items===null};
 }
 const rows=result.error?null:z.array(queueRowSchema).safeParse(result.data??[]);
 if(!rows?.success)return {items:[],next:null,legacy:false,error:true};
 return {...queuePage(rows.data),legacy:false,error:false};
}
