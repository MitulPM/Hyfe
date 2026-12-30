import {test,expect} from "@playwright/test";
import {qualifyCarbonRoleFocus} from "./carbon-role-focus";
import {qualifyStageBLab} from "./stage-b-lab-journeys";
/** Fast local synthetic UI feedback; actual authorization and data integrity
 * remain covered by Stage A's isolated real Auth/Worker qualification. */
test("mass Carbon Glass four-role synthetic Lab interaction",async({page})=>{
 const writes:string[]=[];const badReads:string[]=[];page.on("request",r=>{if(!["GET","HEAD","OPTIONS"].includes(r.method()))writes.push(r.method()+" "+r.url());if(/\.data(?:\?|$)|\/rest\/v1\//.test(r.url()))badReads.push(r.url())});
 await page.goto("/tests/fixtures/workspace/carbon-lab.html");const lab=page.getByLabel("Isolated role experience");await expect(lab.getByRole("heading",{name:/Welcome|Today/})).toBeVisible();await qualifyStageBLab(page,lab);expect(writes).toEqual([]);expect(badReads).toEqual([]);
});

test("Carbon mobile inbox shortcuts and settings anchors remain role-aware",async({page})=>{
 await page.setViewportSize({width:375,height:812});
 await page.goto("/tests/fixtures/workspace/carbon-lab.html");
 const lab=page.getByLabel("Isolated role experience");
 await page.getByRole("button",{name:"Participant",exact:true}).click();
 await lab.getByRole("link",{name:"Notifications",exact:true}).filter({visible:true}).click();
 const inbox=lab.getByRole("navigation",{name:"Inbox sections"});
 await expect(inbox).toBeVisible();
 await expect(inbox.getByRole("link",{name:"Notifications"})).toHaveAttribute("aria-current","page");
 await inbox.getByRole("link",{name:"Messages"}).click();
 await expect(inbox.getByRole("link",{name:"Messages"})).toHaveAttribute("aria-current","page");
 await inbox.getByRole("link",{name:"Invitations"}).click();
 await expect(inbox.getByRole("link",{name:"Invitations"})).toHaveAttribute("aria-current","page");
 await lab.getByLabel("Account and workspace",{exact:true}).click();
 await lab.getByRole("link",{name:"Account settings",exact:true}).click();
 const settings=lab.getByRole("navigation",{name:"Settings sections"});
 await settings.getByRole("link",{name:"Privacy"}).click();
 await expect(settings.getByRole("link",{name:"Privacy"})).toHaveAttribute("aria-current","location");
 await expect(lab.locator("#privacy")).toBeVisible();
 await page.getByRole("button",{name:"Recruiter",exact:true}).click();
 await lab.getByRole("link",{name:"Notifications",exact:true}).filter({visible:true}).click();
 await expect(inbox.getByRole("link",{name:"Invitations"})).toHaveCount(0);
 await inbox.getByRole("link",{name:"Messages"}).click();
 await expect(inbox.getByRole("link",{name:"Messages"})).toHaveAttribute("aria-current","page");
 await page.setViewportSize({width:1280,height:900});
 await expect(inbox).toBeHidden();
});

test("all four role previews use neutral black and distinct work navigation",async({page},testInfo)=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto("/tests/fixtures/workspace/carbon-lab.html");
 await qualifyCarbonRoleFocus(page,page.getByLabel("Isolated role experience"),testInfo);
});

test("task-first organizer to participant notification handoff survives persona switch",async({page},testInfo)=>{
 await page.setViewportSize({width:1440,height:900});await page.goto("/tests/fixtures/workspace/carbon-lab.html");
 const lab=page.getByLabel("Isolated role experience");
 const {qualifyTaskFirstHandoff}=await import("./task-first-handoff");
 await qualifyTaskFirstHandoff(page,lab,testInfo);
});

test("private discovery keeps a single applied-filter form and role action ahead of detail",async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto("/tests/fixtures/workspace/carbon-lab.html");
 const lab=page.getByLabel("Isolated role experience");await page.getByRole("button",{name:"Participant",exact:true}).click();
 await lab.getByRole("button",{name:"Open navigation"}).click();await lab.getByRole("dialog").getByRole("link",{name:"Discover",exact:true}).click();
 await lab.getByLabel("Search events").fill("Signal");await lab.getByRole("button",{name:"Find events",exact:true}).click();
 await expect(lab.locator("form.discovery-search-filters")).toHaveCount(1);await expect(lab.getByRole("link",{name:"Remove filter Signal"})).toBeVisible();
 const eventRow=lab.getByRole("link",{name:/Signal \/ Build Weekend/});expect((await eventRow.textContent())?.startsWith("Signal / Build Weekend")).toBe(true);await eventRow.click();await expect(lab.getByRole("link",{name:"Open workspace"})).toBeVisible();
 expect(await lab.locator(".event-entry-action").evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector(".task-work-grid")!)&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
