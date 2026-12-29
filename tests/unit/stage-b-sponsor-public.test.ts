import {describe,it,expect} from "vitest";
import {publicPackages} from "../../app/domain/stage-b-sponsor";
const event=crypto.randomUUID(),pkg={id:crypto.randomUUID(),event_id:event,name:"Workshop partner",description:"Mentorship",indicative_amount_minor:25000,currency:"INR",active:true,version:1};
describe("public sponsorship projection",()=>{
 it("retains only scoped, active validated package fields",()=>{expect(publicPackages([{...pkg,sponsor_id:crypto.randomUUID(),private_note:"Never share"}],event)).toEqual([pkg]);expect(publicPackages([pkg],crypto.randomUUID())).toEqual([]);});
 it("rejects inactive, malformed, or oversized results instead of presenting unverified terms",()=>{expect(publicPackages([{...pkg,active:false}],event)).toEqual([]);expect(publicPackages([{...pkg,currency:"BTC"}],event)).toEqual([]);expect(publicPackages([...Array(101)].map(()=>pkg),event)).toEqual([]);});
});
