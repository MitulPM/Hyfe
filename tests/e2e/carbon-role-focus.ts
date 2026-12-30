import {expect,type Page,type Locator,type TestInfo} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
/** Verify the role-specific focus contract on the same components in both local and protected Lab. */
export async function qualifyCarbonRoleFocus(page:Page,lab:Locator,testInfo:TestInfo){
 const roles=[["Participant","Teams"],["Organizer","Create event"],["Recruiter","Talent"],["Sponsor","Opportunities"]] as const;
 for(const [role,unique] of roles){
  await page.getByRole("button",{name:role,exact:true}).click();
  const nav=lab.getByRole("navigation",{name:"Workspace navigation"});
  await expect(nav.getByRole("link",{name:unique,exact:true})).toBeVisible();
  for(const [,other] of roles.filter(([r])=>r!==role))await expect(nav.getByRole("link",{name:other,exact:true})).toHaveCount(0);
  const palette=await lab.locator(".hyfe-workspace").evaluate(root=>{
   const read=(selector:string)=>getComputedStyle(root.querySelector(selector)!).backgroundColor;
   return [getComputedStyle(root).backgroundColor,read(".workspace-sidebar"),read(".workspace-top")];
  });
  expect(palette).toEqual(["rgb(8, 8, 8)","rgb(16, 16, 16)","rgb(8, 8, 8)"]);
  const focus=lab.locator("[data-signal=primary]");
  await expect(focus).toHaveCount(1);
  expect(await focus.evaluate(node=>parseFloat(getComputedStyle(node).paddingInlineStart))).toBeGreaterThanOrEqual(22);
  await expect(focus.locator(".ButtonTrigger")).toHaveCount(1);
  await expect(focus.locator(".ButtonTrigger")).toHaveCSS("background-color","rgb(196, 255, 40)");
  await expect(nav.locator(".workspace-link.active")).toHaveCSS("background-color","rgb(32, 32, 32)");
  expect(await focus.getByRole("heading").evaluate(node=>parseFloat(getComputedStyle(node).fontSize))).toBeGreaterThanOrEqual(28);
  const axe=await new AxeBuilder({page}).include('[aria-label="Isolated role experience"]').withTags(["wcag2a","wcag2aa","wcag21aa","wcag22aa"]).analyze();
  expect(axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(node=>node.target)})),role).toEqual([]);

  await page.screenshot({path:testInfo.outputPath(role.toLowerCase()+"-neutral.png")});
 }
}
