import {describe,it,expect} from "vitest";
import {parseRoster,rosterHref,eventOperationsSchema,parseScopedFilters,scopedListHref} from "../../app/domain/event-operations";
describe("event operations",()=>{
 it("keeps the exact event and bounded filters through paging",()=>{const f=parseRoster(new URLSearchParams("q=+Alex+&status=without_team&page=2"));expect(f).toEqual({q:"Alex",status:"without_team",page:2});expect(rosterHref("event",f,3)).toBe("/organize/events/event/people?q=Alex&status=without_team&page=3");});
 it("rejects manipulative filters and maintains organizer context",()=>{const f=parseScopedFilters(new URLSearchParams("q=Alpha&status=other&page=900"),["draft","submitted"]);expect(f.status).toBe("all");expect(f.page).toBe(500);expect(scopedListHref("/submissions","evt",{q:"Alpha",status:"submitted",page:2})).toBe("/submissions?event=evt&workspace=organizer&q=Alpha&status=submitted&page=2");});
 it("refuses unknown or negative summary metrics instead of converting to zero",()=>{expect(eventOperationsSchema.safeParse({registrations_active:-1}).success).toBe(false);});
});

it("opens the active roster by default and retains explicit all-history scope",()=>{const initial=parseRoster(new URLSearchParams());expect(initial.status).toBe("registered");expect(rosterHref("event",initial)).toBe("/organize/events/event/people");const all=parseRoster(new URLSearchParams("status=all"));expect(all.status).toBe("all");expect(rosterHref("event",all)).toBe("/organize/events/event/people?status=all");});
