import {test,expect} from "@playwright/test";
import {qualifyStageBLab} from "./stage-b-lab-journeys";
/** Fast local synthetic UI feedback; actual authorization and data integrity
 * remain covered by Stage A's isolated real Auth/Worker qualification. */
test("mass Carbon Glass four-role synthetic Lab interaction",async({page})=>{
 const writes:string[]=[];const badReads:string[]=[];page.on("request",r=>{if(!["GET","HEAD","OPTIONS"].includes(r.method()))writes.push(r.method()+" "+r.url());if(/\.data(?:\?|$)|\/rest\/v1\//.test(r.url()))badReads.push(r.url())});
 await page.goto("/tests/fixtures/workspace/carbon-lab.html");const lab=page.getByLabel("Isolated role experience");await expect(lab.getByRole("heading",{name:/Welcome|Today/})).toBeVisible();await qualifyStageBLab(page,lab);expect(writes).toEqual([]);expect(badReads).toEqual([]);
});
