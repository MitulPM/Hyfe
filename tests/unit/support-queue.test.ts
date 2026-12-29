import {describe,it,expect} from "vitest";
import {supportFilters,supportHref,supportCursorFilter,supportPage,supportPageSize} from "../../app/domain/support-queue";
const id="8b45d2c6-5d3b-44e1-a57f-67358ab8bacd",at="2026-12-29T11:00:00.123456+00:00";
describe("support queue pagination",()=>{
 it("keeps private history independent of the operator filters",()=>{
  const params=new URLSearchParams({queueState:"resolved",queueCategory:"privacy",mineAt:at,mineId:id,queueAt:at,queueId:id});
  const actor=supportFilters(params,false);expect(actor).toEqual({category:"all",state:"open",mine:{at,id},queue:null});
  const operator=supportFilters(params,true);expect(operator).toEqual({category:"privacy",state:"resolved",mine:{at,id},queue:{at,id}});
  expect(supportFilters(new URL(supportHref(operator),"https://hyfe.invalid").searchParams,true)).toEqual(operator);
 });
 it("accepts only complete validated date/UUID cursors and makes deterministic tie comparisons",()=>{
  expect(supportCursorFilter({at,id},true)).toBe(`created_at.gt.${at},and(created_at.eq.${at},id.gt.${id})`);
  expect(supportCursorFilter({at,id},false)).toContain(`id.lt.${id}`);
  expect(supportCursorFilter({at:at+",id.eq.bad",id},true)).toBeNull();
  expect(supportFilters(new URLSearchParams({queueCategory:"unknown",queueState:"all",queueAt:at}),true)).toEqual({category:"all",state:"open",mine:null,queue:null});
 });
 it("shows only the bounded page and uses the last shown row, never the lookahead",()=>{
  const rows=Array.from({length:supportPageSize+1},(_,i)=>({id:String(i),created_at:at}));
  expect(supportPage(rows)).toEqual({items:rows.slice(0,supportPageSize),next:{id:String(supportPageSize-1),at}});
  expect(supportPage(rows.slice(0,supportPageSize)).next).toBeNull();expect(supportPage([])).toEqual({items:[],next:null});
 });
});
