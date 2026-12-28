import {describe,it,expect} from "vitest";
import {initialKind,mayUseMode,mayRequestMode,modeForLocation,parseMode,modeHref,type ModeAccount} from "../../app/domain/workspace-mode";
import {accountFromProfile} from "../../app/server/auth/workspace";
describe("four workspace modes, three identity types",()=>{
 const student:ModeAccount={name:"Student",identityKind:"student",roles:[],adultAttested:true};
 it("shares student identity and refuses self-elevation",()=>{
  expect(initialKind("organizer")).toBe("student");expect(initialKind("participant")).toBe("student");
  expect(mayUseMode(student,"participant")).toBe(true);expect(mayUseMode(student,"organizer")).toBe(false);expect(mayRequestMode(student,"organizer")).toBe(true);expect(mayRequestMode(student,"recruiter")).toBe(false);expect(mayUseMode({...student,roles:["recruiter"]},"recruiter")).toBe(false);
  expect(mayUseMode({...student,roles:["organizer"]},"organizer")).toBe(true);
 });
 it("requires active grants from the verified projection",()=>{
  const account=accountFromProfile({identity_kind:"recruiter",role_grants:[{role:"recruiter",revoked_at:"2025-01-01"}]});
  expect(mayUseMode(account,"participant")).toBe(false);expect(mayUseMode(account,"recruiter")).toBe(false);expect(mayRequestMode(account,"recruiter")).toBe(true);
  expect(mayUseMode({...account,roles:["recruiter"]},"recruiter")).toBe(true);
 });
 it("validates mode and preserves shared context without granting authority",()=>{
  expect(parseMode("https://elsewhere.test")).toBeNull();expect(modeForLocation("/organize/events/id")).toBe("organizer");expect(modeForLocation("/notifications","?workspace=sponsor")).toBe("sponsor");expect(modeHref("/reports?event=test","organizer")).toBe("/reports?event=test&workspace=organizer");expect(mayUseMode(student,modeForLocation("/notifications","?workspace=sponsor"))).toBe(false);
 });
});
