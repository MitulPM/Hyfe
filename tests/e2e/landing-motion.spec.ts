import { expect,test } from "@playwright/test";

test("landing preview and motion controls remain usable on desktop and phone",async({page})=>{
 for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
  await page.setViewportSize(viewport);await page.goto("/");
  await expect(page.locator(".neon-landing")).toHaveAttribute("data-client-ready","yes",{timeout:30000});
  await expect(page.getByRole("heading",{level:1})).toContainText("The hackathon");
  await expect(page.locator(".neon-scene")).toBeVisible();
  expect(await page.locator(".neon-hero img").count()).toBe(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  await page.getByRole("button",{name:"Pause motion"}).click();
  await expect(page.getByRole("button",{name:"Resume motion"})).toHaveAttribute("aria-pressed","true");
  await page.getByRole("button",{name:"Resume motion"}).click();
  await page.getByRole("link",{name:"See it in action"}).click();
  await page.getByRole("button",{name:"Register in example"}).click();
  await page.getByRole("button",{name:"Create example team"}).click();
  await page.getByRole("button",{name:"Submit example project"}).click();
  await expect(page.getByText("Awaiting review",{exact:true}).first()).toBeVisible();
  await page.getByRole("button",{name:"Reset"}).click();
  await expect(page.getByText("Registration open")).toBeVisible();
  await page.getByRole("button",{name:"Judges"}).click();
  await expect(page.getByText("Give every project a fair look.")).toBeVisible();
 }
});

test("reduced-motion preference keeps a legible, usable scene",async({page})=>{
 await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
 expect(await page.locator(".neon-fallback-space").evaluate(el=>getComputedStyle(el).animationName)).toBe("none");
 await expect(page.getByRole("link",{name:"Explore hackathons"}).first()).toBeVisible();
});

test("WebGL-capable renderer produces the real scene",async({page},testInfo)=>{
 await page.setViewportSize({width:1200,height:800});
 await page.emulateMedia({reducedMotion:"reduce"});
 const errors:string[]=[];
 page.on("console",message=>{if(message.type()==="error"&&/WebGL|shader|THREE/i.test(message.text()))errors.push(message.text())});
 await page.goto("/");
 await expect(page.locator(".neon-scene")).toHaveAttribute("data-renderer","webgl",{timeout:30000});
 await expect(page.locator(".neon-webgl")).toBeVisible();
 const pixels=await page.locator("canvas.neon-webgl").screenshot();
 expect(pixels.byteLength).toBeGreaterThan(5000);
 expect(errors).toEqual([]);
 await page.screenshot({path:testInfo.outputPath("webgl-hero.png")});
});
