import {describe,it,expect} from "vitest";
import {historicalProject,safeProjectLink} from "../../app/domain/submission-history";
const id="00000000-0000-4000-8000-000000000001",event_id="00000000-0000-4000-8000-000000000002",team_id="00000000-0000-4000-8000-000000000003",scope={id,event_id,team_id};
describe("historical project evidence",()=>{
 it("requires exact record, event, team and revision",()=>{const snapshot={...scope,version:2,title:"Old draft",status:"draft"};expect(historicalProject(snapshot,scope,2)?.title).toBe("Old draft");expect(historicalProject(snapshot,scope,3)).toBeNull();expect(historicalProject({...snapshot,team_id:event_id},scope,2)).toBeNull();expect(historicalProject({version:2},scope,2)).toBeNull();});
 it("permits only valid web URLs",()=>{expect(safeProjectLink("https://example.test/project")).toBe("https://example.test/project");expect(safeProjectLink("javascript:alert(1)")).toBeNull();expect(safeProjectLink("https://")).toBeNull();});
});
