import {describe,it,expect} from "vitest";
import {parseInviteView,inviteHref,inviteStatusLabel} from "../../app/domain/team-invitations";
describe("team invitation lifecycle",()=>{
 it("retains exact team and page in private inbox",()=>{const team="00000000-0000-4000-8000-000000000001";expect(parseInviteView(new URLSearchParams("view=sent&page=2&team="+team))).toEqual({view:"sent",page:2,team});expect(inviteHref("history",1,team)).toBe("/invites?view=history&team="+team);});
 it("renders withdrawn state without reinterpreting accepted or expired",()=>{expect(inviteStatusLabel("revoked","sent")).toBe("Withdrawn");expect(inviteStatusLabel("expired","received")).toBe("Expired");expect(inviteStatusLabel("pending","received")).toBe("Awaiting your response");});
});
