import {expect,type Page} from "@playwright/test";
const views={all:"All",attention:"Needs attention",upcoming:"Upcoming",waiting:"Awaiting reply",history:"History"} as const;
type View=keyof typeof views;
function localOnly(origin:string){if(origin!=="http://127.0.0.1:5173"||process.env.VITE_SUPABASE_URL!=="http://127.0.0.1:54321")throw Error("Refusing nonlocal recruitment qualification");}
/** Invoke on the actual authenticated participant/recruiter page at the
 * existing proposed, accepted or cancelled checkpoints; never seed state. */
export async function assertInterviewQueueBrowser({origin,page,role,view,requestId,present=true}:{origin:string;page:Page;role:"participant"|"recruiter";view:View;requestId:string;present?:boolean}){
 localOnly(origin);const base=role==="recruiter"?"/recruit/pipeline":"/app/interviews";
 await page.goto(origin+base);
 const tab=page.getByRole("navigation",{name:"Interview filters"}).getByRole("link",{name:new RegExp("^"+views[view])});
 await expect(tab).toBeVisible();await tab.click();await expect(tab).toHaveAttribute("aria-current","page");
 const row=page.locator('article[data-interview-id="'+requestId+'"]');
 if(present){
  await expect(row).toBeVisible();
  const exact=row.locator('a[href*="focus='+requestId+'"]');
  await expect(exact).toBeVisible();await exact.click();
  await expect(page).toHaveURL(url=>url.pathname===base&&url.searchParams.get("focus")===requestId);
  const detail=page.locator('article[data-interview-id="'+requestId+'"]');
  await expect(detail).toBeVisible();await expect(detail.getByRole("link",{name:"Back to interviews"})).toBeVisible();
  if(view==="history"){await detail.getByText("Activity and safety",{exact:true}).click();await expect(detail.locator("ol li").first()).toBeVisible();}
 }else await expect(row).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2)).toBe(true);
}
/** Run after the ordinary participant evidence request, before review. */
export async function assertOwnerEvidenceReceiptBrowser({origin,page,eventId,label}:{origin:string;page:Page;eventId:string;label:string}){
 localOnly(origin);await page.goto(origin+"/notifications?workspace=organizer");
 const link=page.locator('a[href="/organize/events/'+eventId+'/talent-evidence?view=pending"]');
 await expect(link.first()).toBeVisible();expect(await link.first().textContent()).not.toContain(label);await link.first().click();
 await expect(page.getByRole("heading",{name:"Project evidence review"})).toBeVisible();await expect(page.getByRole("link",{name:"Needs review",exact:true})).toHaveAttribute("aria-current","page");await expect(page.getByRole("heading",{name:label,exact:true})).toBeVisible();
}
/** Run after ordinary owner approval/decline. Exact focus cannot include
 * another participant's evidence and exposes no label in the notification. */
export async function assertParticipantEvidenceReceiptBrowser({origin,page,evidenceId,label}:{origin:string;page:Page;evidenceId:string;label:string}){
 localOnly(origin);await page.goto(origin+"/notifications");
 const link=page.locator('a[href="/app/talent-evidence?focus='+evidenceId+'"]');
 await expect(link.first()).toBeVisible();expect(await link.first().textContent()).not.toContain(label);await link.first().click();
 await expect(page.getByRole("heading",{name:"Your project evidence"})).toBeVisible();await expect(page.getByRole("link",{name:"View all project evidence"})).toBeVisible();await expect(page.getByText(label,{exact:true})).toBeVisible();
}
