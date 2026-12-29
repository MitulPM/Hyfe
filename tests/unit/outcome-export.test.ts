import {describe,it,expect} from "vitest";
import {csvCell,outcomeDocument,outcomeCSV,outcomeDownloadHref} from "../../app/domain/outcome-export";
describe("version-bound outcome exports",()=>{
 it("neutralizes spreadsheet formulas, escapes quotes, preserves true numbers",()=>{expect(csvCell(" =SUM(1)")).toBe('"\' =SUM(1)"');expect(csvCell('@cmd')).toBe('"\'@cmd"');expect(csvCell('A,"B"')).toBe('"A,""B"""');expect(csvCell(3)).toBe("3")});
 it("does not fabricate attendance, scores or source hashes for an unjudged event",()=>{const doc=outcomeDocument("Synthetic event",{event_version:2,published_at:"2026-12-29",registrations:3,teams:1,submitted_projects:1});expect(doc).not.toHaveProperty("source_hash");expect(doc.placements).toEqual([]);expect(outcomeCSV(doc)).toContain("Recorded registrations are not attendance");expect(outcomeDownloadHref("safe slug","unjudged",2)).toBe("/events/safe%20slug/outcome-download?kind=unjudged&version=2&format=csv")});
});
