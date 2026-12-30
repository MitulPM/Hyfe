import {describe,it,expect} from "vitest";
import {participantFocus,organizerFocus} from "../../app/domain/workspace-focus";
const now=Date.parse("2026-12-30T09:00:00Z"),event={id:"event",title:"Signal",starts_at:"2026-12-30T10:00:00Z",ends_at:"2026-12-31T10:00:00Z",submission_deadline:"2026-12-31T09:00:00Z",published_at:"2026-12-29T12:00:00Z",cancelled_at:null},team={id:"team",name:"Circuit"},project={id:"p",title:"Circuit project",status:"draft",team_id:"team",event_id:"event"};
describe("task focus follows real lifecycle",()=>{
 it("does not suggest writing through unavailable data",()=>{expect(participantFocus({event,team,project,projectError:true,teamError:false,now}).to).toBe("/app/events/event");});
 it("routes to existing project instead of repeating setup",()=>{expect(participantFocus({event,team,project,projectError:false,teamError:false,now}).to).toBe("/submissions/p");});
 it("offers team only while forming is possible",()=>{expect(participantFocus({event,projectError:false,teamError:false,now}).label).toBe("Form your team");expect(participantFocus({event,projectError:false,teamError:false,now:Date.parse("2027-01-01")}).label).toBe("View outcomes");});
 it("requires published draft review and preserves history",()=>{expect(organizerFocus({...event,published_at:null},null,now).label).toBe("Review draft");expect(organizerFocus({...event,cancelled_at:event.published_at},null,now).label).toBe("View event history");});
});
