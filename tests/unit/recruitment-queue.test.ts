import {describe,it,expect} from "vitest";
import {interviewHref,interviewViewIncludes,parseInterviewQueue,interviewQueuePage} from "../../app/domain/stage-b-recruitment";
const id="00000000-0000-4000-8000-000000000049",now=Date.parse("2026-12-29T12:00:00Z");
const range={proposed_start:"2026-12-29T13:00:00Z",proposed_end:"2026-12-29T14:00:00Z"};
describe("recruitment scoped queue contracts",()=>{
 it("preserves typed time+UUID cursor and rejects partial or malformed cursors",()=>{
  const href=interviewHref("/recruit/pipeline","upcoming",{id,start:range.proposed_start});
  expect(parseInterviewQueue(new URL(href,"https://example.test").searchParams)).toEqual({view:"upcoming",cursor:{id,start:range.proposed_start},focus:null});
  expect(parseInterviewQueue(new URLSearchParams({view:"invalid",after:id,start:"not-time"}))).toEqual({view:"all",cursor:null,focus:null});
  expect(parseInterviewQueue(new URLSearchParams({view:"history",after:id,start:range.proposed_start,focus:id})).cursor).toBe(null);
 });
 it("distinguishes role attention, future proposals, accepted interval and history",()=>{
  const p={...range,status:"proposed" as const};
  expect(interviewViewIncludes(p,"attention",true,now)).toBe(true);expect(interviewViewIncludes(p,"attention",false,now)).toBe(false);expect(interviewViewIncludes(p,"waiting",false,now)).toBe(true);
  expect(interviewViewIncludes(p,"attention",false,now+7200000)).toBe(true);expect(interviewViewIncludes(p,"waiting",true,now+7200000)).toBe(false);
  const s={...p,status:"scheduled" as const};expect(interviewViewIncludes(s,"upcoming",true,now)).toBe(true);expect(interviewViewIncludes(s,"attention",false,now+7200000)).toBe(true);expect(interviewViewIncludes({...p,status:"declined"},"history",false,now)).toBe(true);
 });
 it("validates a server cursor and bounded role counts without coercion",()=>{
  expect(interviewQueuePage.safeParse({items:[],counts:{all:1,attention:0,upcoming:1,waiting:0,history:0},next_after:{id,start:range.proposed_start}}).success).toBe(true);
  expect(interviewQueuePage.safeParse({items:[],counts:{all:-1,attention:0,upcoming:1,waiting:0,history:0},next_after:null}).success).toBe(false);
 });
});
