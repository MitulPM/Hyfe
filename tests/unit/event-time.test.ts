import {describe,it,expect} from "vitest";
import {eventLocalInput,eventLocalToInstant,eventTimeLabel,isEventZone,normalizeEventSchedule} from "../../app/domain/event-time";
import {teamCoverage} from "../../app/domain/event-operations";
const ops={registrations_active:5,registrations_cancelled:2,participants_without_team:2,teams_active:2,projects_draft:1,projects_submitted:1,projects_withdrawn:1,updates:1};
describe("event timezone contract",()=>{
 it("round-trips India and midnight across a UTC date boundary",()=>{
  const zone="Asia/Kolkata",local="2027-01-02T00:15",utc="2027-01-01T18:45:00.000Z";
  expect(eventLocalToInstant(local,zone)).toEqual({ok:true,iso:utc});expect(eventLocalInput(utc,zone)).toBe(local);
  expect(eventTimeLabel(utc,zone)).toContain("GMT+5:30");expect(eventTimeLabel(utc,zone,false)).toContain("2 Jan");
 });
 it("uses the date-specific offset, including fractional-hour zones",()=>{
  expect(eventLocalToInstant("2026-07-10T09:00","America/New_York")).toEqual({ok:true,iso:"2026-07-10T13:00:00.000Z"});
  expect(eventLocalToInstant("2026-01-10T09:00","America/New_York")).toEqual({ok:true,iso:"2026-01-10T14:00:00.000Z"});
  expect(eventLocalToInstant("2027-01-02T10:00","Asia/Kathmandu")).toEqual({ok:true,iso:"2027-01-02T04:15:00.000Z"});
 });
 it("rejects spring gaps and fall overlaps, including Lord Howe's half hour",()=>{
  expect(eventLocalToInstant("2026-03-08T02:30","America/New_York")).toMatchObject({ok:false,error:expect.stringContaining("does not exist")});
  expect(eventLocalToInstant("2026-11-01T01:30","America/New_York")).toMatchObject({ok:false,error:expect.stringContaining("occurs twice")});
  expect(eventLocalToInstant("2026-10-04T02:15","Australia/Lord_Howe")).toMatchObject({ok:false});
 });
 it("rejects impossible dates and invalid zones and retains precise instants",()=>{
  expect(eventLocalToInstant("2026-02-30T10:00","UTC").ok).toBe(false);expect(isEventZone("bad/zone")).toBe(false);
  expect(eventLocalToInstant("2027-01-02T00:15:42.123","Asia/Kolkata")).toEqual({ok:true,iso:"2027-01-01T18:45:42.123Z"});
  expect(eventLocalInput("2027-01-01T18:45:42.123Z","Asia/Kolkata")).toBe("2027-01-02T00:15:42.123");
 });
 it("explicit local form and old UTC callers have different, deliberate contracts",()=>{
  const raw={timezone:"Asia/Kolkata",starts_at:"2027-01-02T10:00"};
  expect(normalizeEventSchedule(raw).data.starts_at).toBe("2027-01-02T10:00:00.000Z");
  expect(normalizeEventSchedule({...raw,schedule_basis:"event-local"}).data.starts_at).toBe("2027-01-02T04:30:00.000Z");
  expect(normalizeEventSchedule({...raw,starts_at:"2027-01-02T10:00:00Z"}).data.starts_at).toBe("2027-01-02T10:00:00Z");
  expect(normalizeEventSchedule({...raw,schedule_basis:"event-local",starts_at:"2027-01-02T10:00:00Z"}).ok).toBe(false);
  expect(normalizeEventSchedule({...raw,timezone:"bad/zone"}).ok).toBe(false);
  expect(normalizeEventSchedule({title:"Draft"}).data.starts_at).toBeNull();
 });
});
describe("pilot current coverage",()=>{
 it("uses active registrations as the exact denominator",()=>expect(teamCoverage(ops)).toEqual({total:5,inTeam:3,withoutTeam:2,percent:60}));
 it("does not invent coverage for an empty denominator or inconsistent records",()=>{
  expect(teamCoverage({...ops,registrations_active:0,participants_without_team:0})?.percent).toBeNull();
  expect(teamCoverage({...ops,participants_without_team:6})).toBeNull();expect(teamCoverage(null)).toBeNull();
 });
});
