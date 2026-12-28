import { describe, it, expect } from "vitest";
import { scopedId } from "../../app/server/event-scope";
const event="00000000-0000-4000-8000-000000000001";
describe("event context",()=>{
 it("uses the selected event rather than an undefined route param",()=>expect(scopedId(new Request(`https://hyfe.example/reports?event=${event}`))).toBe(event));
 it("redirects missing or malformed event selections before querying",()=>{for(const path of ["/reports","/reports?event=undefined"]){try{scopedId(new Request(`https://hyfe.example${path}`));throw Error("expected redirect")}catch(e){expect(e).toMatchObject({status:302});expect((e as Response).headers.get("Location")).toBe("/app/events");}}});
});
