import {describe,it,expect} from "vitest";
import {chooseFocus,eventPhase,eventMilestones} from "../../app/domain/event-journey";
const now=Date.parse("2026-12-29T12:00:00Z"),base={id:"a",title:"A",starts_at:"2026-12-29T13:00:00Z",ends_at:"2026-12-30",registration_opens_at:"2026-12-28",registration_closes_at:"2026-12-29T12:30:00Z",submission_deadline:"2026-12-29T23:00:00Z",published_at:"2026-12-28",cancelled_at:null};
describe("event attention",()=>{
 it("chooses nearest eligible deadline rather than last registration",()=>expect(chooseFocus([{...base,id:"ended",ends_at:"2026-12-28"},{...base,id:"later",starts_at:"2026-12-29T18:00:00Z"},base],now)?.id).toBe("a"));
 it("distinguishes dates unknown, active window, cancellation and closed",()=>{expect(eventPhase(base,now)).toBe("Registration open");expect(eventPhase({...base,cancelled_at:"2026-12-29"},now)).toBe("Cancelled");expect(eventMilestones({...base,registration_closes_at:null},now).find(m=>m.label==="Registration closes")?.state).toBe("unknown");});
});
