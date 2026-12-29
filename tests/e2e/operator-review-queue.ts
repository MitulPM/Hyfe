import {expect,type Page} from "@playwright/test";
/** Invoke only with the isolated operator account after real local Stage B closure. */
export async function qualifyOperatorQueueUI(page:Page,origin:string,ownerName:string){
 await page.goto(origin+"/app/settings/approvals");
 const availability=page.locator("section.dash-panel").filter({has:page.getByRole("heading",{name:"Relationship availability"})});
 await expect(availability.getByText("Recruitment",{exact:true})).toBeVisible();await expect(availability.getByText("Sponsorship",{exact:true})).toBeVisible();
 await expect(availability.getByText("Closed",{exact:true})).toHaveCount(2);
 await page.getByLabel("Request state").selectOption("approved");await page.getByLabel("Workspace role").selectOption("organizer");await page.getByRole("button",{name:"Apply filters"}).click();
 await expect(page).toHaveURL(/state=approved.*role=organizer/);await expect(page.getByLabel("Request state")).toHaveValue("approved");
 const reviewed=page.locator("section.dash-panel").filter({has:page.getByRole("heading",{name:ownerName,exact:true})});
 await expect(reviewed.getByText("approved · organizer",{exact:true})).toBeVisible();
 await reviewed.getByText("Latest recorded decision",{exact:true}).click();
 await expect(reviewed.getByText("Synthetic isolated fixture approval",{exact:true})).toBeVisible();
 await expect(page.getByText("approved · recruiter",{exact:true})).toHaveCount(0);
 console.log("OPERATOR_QUEUE_UI: real operator only, independent closed capability statuses, state/role filters, exact latest audit reason.");
}
