import {describe,expect,it,vi} from "vitest";
import {legacyQueue,missingQueueRpc,queueFilters,queueHref,queuePage,queueRowSchema,relationshipReleaseStatus,queuePageSize} from "../../app/domain/operator-review-queue";
import {loadOperatorQueue} from "../../app/server/queries/operator-review-queue";
const user="12345678-1234-4123-8123-123456789012",at="2026-12-29T11:00:00.123456+00:00";
const sample={user_id:user,requested_role:"organizer" as const,requested_at:at,state:"pending" as const,reviewed_at:null,display_name:"Example",identity_kind:"student",queue_rank:0,last_decision:null,last_reason:null,last_decided_at:null};
describe("operator review queue",()=>{
 it("validates filters and requires a complete stable cursor, preserving microseconds",()=>{
  expect(queueFilters(new URLSearchParams("state=bad&role=bad&after_rank=0"))).toEqual({state:"all",role:"all",cursor:null});
  const filters=queueFilters(new URLSearchParams("state=pending&role=organizer"));
  const href=queueHref(filters,{rank:0,at,user,role:"organizer"});
  expect(queueFilters(new URL(href,"https://example.test").searchParams)).toEqual({...filters,cursor:{rank:0,at,user,role:"organizer"}});
 });
 it("derives the next cursor from the exact last visible tuple",()=>{
  expect(queueRowSchema.safeParse(sample).success).toBe(true);
  const rows=Array.from({length:queuePageSize+1},(_,n)=>({...sample,user_id:`12345678-1234-4123-8123-${String(n+100).padStart(12,"0")}`}));
  expect(queuePage(rows)).toEqual({items:rows.slice(0,queuePageSize),next:{rank:0,at,user:rows[queuePageSize-1].user_id,role:"organizer"}});
  expect(queuePage(rows.slice(1)).next).toBeNull();
 });
 it("keeps legacy returned rows available but does not invent audit information",()=>{
  const legacy=[{...sample,state:"approved"},{...sample,user_id:"12345678-1234-4123-8123-123456789013",requested_role:"recruiter"}];
  const result=legacyQueue(legacy,{state:"all",role:"all",cursor:null})!;
  expect(result.map(r=>r.state)).toEqual(["pending","approved"]);expect(result.every(r=>r.last_decision===null)).toBe(true);
  expect(legacyQueue(legacy,{state:"pending",role:"organizer",cursor:null})).toEqual([]);
  expect(legacyQueue([{...sample,user_id:"bad"}],{state:"all",role:"all",cursor:null})).toBeNull();
 });
 it("allows legacy fallback only for a missing RPC, never an authorization failure",()=>{
  expect(missingQueueRpc({code:"PGRST202"})).toBe(true);expect(missingQueueRpc({code:"42883"})).toBe(true);expect(missingQueueRpc({code:"42501"})).toBe(false);expect(missingQueueRpc({code:"57014"})).toBe(false);
 });
 it("uses explicit bounded arguments, strips unexpected private data and falls back only for missing schema",async()=>{
  const filters=queueFilters(new URLSearchParams("state=pending&role=organizer"));
  const rpc=vi.fn().mockResolvedValueOnce({data:[{...sample,email:"must-not-pass"}],error:null});
  const result=await loadOperatorQueue({rpc} as never,filters);expect(result.items[0]).toEqual(sample);expect(result.legacy).toBe(false);
  expect(rpc).toHaveBeenCalledWith("list_workspace_access_page",{p_state:"pending",p_role:"organizer",p_after_rank:null,p_after_at:null,p_after_user:null,p_after_role:null,p_limit:26});
  rpc.mockReset().mockResolvedValueOnce({data:null,error:{code:"42501"}});expect(await loadOperatorQueue({rpc} as never,filters)).toMatchObject({items:[],legacy:false,error:true});expect(rpc).toHaveBeenCalledTimes(1);
  rpc.mockReset().mockResolvedValueOnce({data:null,error:{code:"PGRST202"}}).mockResolvedValueOnce({data:[sample],error:null});expect(await loadOperatorQueue({rpc} as never,filters)).toMatchObject({items:[sample],legacy:true,error:false,next:null});expect(rpc).toHaveBeenNthCalledWith(2,"list_workspace_access_requests");
 });
 it("keeps the two release capabilities independent and distinguishes absence from closure",()=>{
  expect(relationshipReleaseStatus({recruiting_enabled:false,sponsorship_enabled:true},null)).toEqual({recruiting:"closed",sponsorship:"open"});
  expect(relationshipReleaseStatus(null,{code:"PGRST205"})).toEqual({recruiting:"schema-missing",sponsorship:"schema-missing"});
  expect(relationshipReleaseStatus(null,{code:"42501"})).toEqual({recruiting:"unavailable",sponsorship:"unavailable"});
  expect(relationshipReleaseStatus(null,null)).toEqual({recruiting:"unavailable",sponsorship:"unavailable"});
 });
});
