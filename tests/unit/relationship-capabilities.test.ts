import {describe,it,expect} from "vitest";
import {closedRelationships,relationshipCapabilities} from "../../app/domain/relationship-capabilities";
import {notificationDestination} from "../../app/domain/notifications";
const id="00000000-0000-4000-8000-000000000001";
describe("closed relationship release gate",()=>{
 it("fails closed on missing, malformed, or unavailable database flags",()=>{expect(relationshipCapabilities(null)).toEqual(closedRelationships);expect(relationshipCapabilities({recruiting_enabled:"true",sponsorship_enabled:1})).toEqual(closedRelationships);});
 it("independently opens only explicit booleans",()=>expect(relationshipCapabilities({recruiting_enabled:true,sponsorship_enabled:false})).toEqual({recruiting:true,sponsorship:false}));
 it("routes exact relationship notification types without constructing arbitrary links",()=>{
  expect(notificationDestination({type:"interview_requested",resource_type:"interview_request",resource_id:id},"participant").href).toBe(`/app/interviews?focus=${id}`);
  expect(notificationDestination({type:"interview_response",resource_type:"interview_request",resource_id:id},"recruiter").href).toBe(`/recruit/pipeline?focus=${id}`);
  expect(notificationDestination({type:"sponsor_interest",resource_type:"sponsorship_interest",resource_id:id},"sponsor").href).toBe(`/sponsor/interests/${id}`);
  expect(notificationDestination({type:"sponsor_interest",resource_type:"sponsorship_interest",resource_id:id},"organizer").href).toBe(`/organize/sponsorship/${id}`);
  expect(notificationDestination({type:"sponsor_interest",resource_type:"sponsorship_interest",resource_id:"//bad"},"sponsor").href).toBe(null);
 });
});
