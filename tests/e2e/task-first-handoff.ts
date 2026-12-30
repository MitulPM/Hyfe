import {expect,type Page,type Locator,type TestInfo} from "@playwright/test";
/** Disposable Lab workflow, no production write; same state across role switch. */
export async function qualifyTaskFirstHandoff(page:Page,lab:Locator,info:TestInfo){
 await page.getByRole("button",{name:"Organizer",exact:true}).click();
 await expect(lab.getByRole("heading",{name:"Organizer workspace"})).toBeVisible();
 await lab.getByRole("region",{name:"Published events"}).getByRole("link",{name:/Signal \/ Build Weekend/}).click();
 await lab.getByRole("navigation",{name:"Event navigation"}).getByRole("link",{name:"Updates",exact:true}).click();
 await expect(lab.getByRole("heading",{name:"Event updates"})).toBeVisible();
 const headline="Check-in moved to 10 AM";
 await lab.getByLabel("Title",{exact:true}).fill(headline);
 await lab.getByLabel("Update",{exact:true}).fill("Signal / Build Weekend check-in is now 10 AM UTC.");
 await lab.getByRole("button",{name:"Publish update"}).click();
 await expect(lab.getByRole("heading",{name:headline})).toBeVisible();
 await page.screenshot({path:info.outputPath("organizer-update-confirmed.png")});
 await page.getByRole("button",{name:"Participant",exact:true}).click();
 const news=lab.getByRole("region",{name:"Latest event updates"});
 await expect(news.getByRole("link",{name:new RegExp(headline)})).toBeVisible();
 await expect(news.getByRole("link",{name:new RegExp(headline)})).toContainText("Signal / Build Weekend");
 await page.screenshot({path:info.outputPath("participant-update-attention.png")});
 await news.getByRole("link",{name:new RegExp(headline)}).click();
 await expect(lab.getByRole("article",{name:"Selected update"})).toContainText("10 AM UTC");
 await expect(lab.getByRole("heading",{name:"Event updates"})).toBeVisible();
 await expect(lab.getByText("Signal / Build Weekend",{exact:true})).toBeVisible();
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:"reduce"});
 await page.getByRole("button",{name:"Organizer",exact:true}).click();
 await expect(lab.getByRole("heading",{name:"Organizer workspace"})).toBeVisible();
 await expect(lab.locator("[data-signal=primary] .ButtonTrigger")).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
 await page.screenshot({path:info.outputPath("organizer-mobile-task.png"),fullPage:true});
 await page.setViewportSize({width:1440,height:900});await page.emulateMedia({reducedMotion:"no-preference"});
}
