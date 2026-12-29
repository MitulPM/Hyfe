import {expect,type Page} from "@playwright/test";
/** Existing authenticated disposable browser storage only. This check proves an
 * ordinary SSR form is reachable with JS off without adding any mutation. The
 * adjacent real Auth journey performs and checks the actual authorized write. */
export async function assertNativeCarbonForm({actor,url,summary,submit,field,expectedHidden,scope}:{actor:Page;url:string;summary:string;submit:string;field?:string;expectedHidden:Record<string,string>;scope?:string}){
 if(!url.startsWith("http://127.0.0.1:5173/")||process.env.VITE_SUPABASE_URL!=="http://127.0.0.1:54321")throw Error("Refusing nonlocal native fallback test");
 const browser=actor.context().browser();if(!browser)throw Error("Browser not available");
 const context=await browser.newContext({storageState:await actor.context().storageState(),javaScriptEnabled:false});
 try{const page=await context.newPage();await page.goto(url);const root=scope?page.locator(scope):page.locator("body");const trigger=root.locator("summary").filter({hasText:new RegExp("^"+summary.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"$")});await expect(trigger).toBeVisible();await trigger.click();const form=root.locator("form").filter({has:page.getByRole("button",{name:submit,exact:true})});await expect(form).toHaveCount(1);await expect(form).toHaveAttribute("method","post");await expect(form.getByRole("button",{name:submit,exact:true})).toBeVisible();if(field)await expect(form.getByLabel(field)).toBeVisible();for(const [name,value] of Object.entries(expectedHidden))await expect(form.locator(`input[type=hidden][name="${name}"]`)).toHaveValue(value);}
 finally{await context.close()}
}
