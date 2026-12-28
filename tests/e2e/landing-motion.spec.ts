import { expect,test,type Page } from "@playwright/test";

async function ready(page:Page){
 const problems:string[]=[];
 page.on("pageerror",error=>problems.push(error.message));
 page.on("requestfailed",request=>problems.push(`${request.url()}: ${request.failure()?.errorText}`));
 await page.goto("/",{waitUntil:"load"});
 try{await expect(page.locator(".neon-landing")).toHaveAttribute("data-client-ready","yes",{timeout:30000});}
 catch(error){throw new Error(`Landing hydration did not finish. Browser diagnostics: ${problems.join("; ")}`,{cause:error});}
}

// Compact, public-only visual evidence for reviewing the exact CI render.
async function logPreview(page:Page,png:Buffer,label:string){
 const jpeg=await page.evaluate(async encoded=>{
  const img=new Image();img.src="data:image/png;base64,"+encoded;await img.decode();
  const canvas=document.createElement("canvas");canvas.width=Math.min(640,img.width);canvas.height=Math.round(img.height*canvas.width/img.width);
  const ctx=canvas.getContext("2d")!;ctx.drawImage(img,0,0,canvas.width,canvas.height);
  return canvas.toDataURL("image/jpeg",.72).split(",")[1];
 },png.toString("base64"));
 console.log(`HYFE_VISUAL_${label}=${jpeg}`);
}
for(const viewport of [{name:"desktop",width:1280,height:800},{name:"phone",width:390,height:844}]){
 test(`landing preview and motion controls remain usable on ${viewport.name}`,async({page})=>{
  await page.setViewportSize(viewport);await ready(page);
  await expect(page.getByRole("heading",{level:1})).toContainText("The hackathon");
  await expect(page.locator(".neon-scene")).toBeVisible();
  if(viewport.name==="phone"){
   await logPreview(page,await page.screenshot(),"PHONE");
   await page.getByRole("button",{name:"Open navigation"}).press("Enter");
   await expect(page.getByRole("navigation",{name:"Mobile navigation"})).toBeVisible();
   await page.getByRole("navigation",{name:"Mobile navigation"}).getByRole("link",{name:"Who it’s for"}).press("Escape");
   await expect(page.getByRole("button",{name:"Open navigation"})).toBeFocused();
  }
  expect(await page.locator(".neon-hero img").count()).toBe(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  await page.getByRole("button",{name:"Pause motion"}).press("Enter");
  await expect(page.getByRole("button",{name:"Resume motion"})).toHaveAttribute("aria-pressed","true");
  await page.getByRole("button",{name:"Resume motion"}).press("Enter");
  await page.getByRole("link",{name:"See it in action"}).click();
  await page.getByRole("button",{name:"Register in example"}).click();
  await page.getByRole("button",{name:"Create example team"}).click();
  await page.getByRole("button",{name:"Submit example project"}).click();
  await expect(page.getByText("You’ve reached the review stage.")).toBeVisible();
  await page.getByRole("button",{name:"Reset"}).click();
  await expect(page.getByText("Registration open")).toBeVisible();
  await page.getByRole("button",{name:"Judges"}).press("Enter");
  await expect(page.getByText("Give every project a fair look.")).toBeVisible();
 });
}

test("reduced-motion preference keeps a legible, usable scene",async({page})=>{
 await page.emulateMedia({reducedMotion:"reduce"});await ready(page);
 expect(await page.locator(".neon-fallback-space").evaluate(el=>getComputedStyle(el).animationName)).toBe("none");
 await expect(page.getByRole("link",{name:"Explore hackathons"}).first()).toBeVisible();
});

// Decode the actual composited screenshot and measure the bright pixel area.
// A small neon highlight is desirable. Broad overexposure is not.
async function brightness(page:Page,png:Buffer){
 return page.evaluate(async encoded=>{
  const img=new Image();img.src="data:image/png;base64,"+encoded;await img.decode();
  const canvas=document.createElement("canvas");canvas.width=img.width;canvas.height=img.height;
  const ctx=canvas.getContext("2d")!;ctx.drawImage(img,0,0);
  const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  let bright=0,visible=0,mean=0;for(let i=0;i<rgba.length;i+=4){const l=.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2];if(l>210)bright++;if(l>18)visible++;mean+=l;}
  const n=rgba.length/4;return {brightFraction:bright/n,visibleFraction:visible/n,mean:mean/n};
 },png.toString("base64"));
}
test("WebGL scene renders and avoids excessive brightness after startup",async({page},testInfo)=>{
 await page.setViewportSize({width:1200,height:800});
 const errors:string[]=[];
 page.on("console",message=>{if(message.type()==="error"&&/WebGL|shader|THREE/i.test(message.text()))errors.push(message.text())});
 await ready(page);
 await expect(page.locator(".neon-scene")).toHaveAttribute("data-renderer","webgl",{timeout:30000});
 const canvas=page.locator("canvas.neon-webgl");await expect(canvas).toBeVisible();
 await page.waitForTimeout(700); // let fallback-to-WebGL crossfade finish
 const a=await canvas.screenshot({path:testInfo.outputPath("webgl-start.png")});
 await page.waitForTimeout(4000); // owner observed the change after 3–4 seconds
 const b=await canvas.screenshot({path:testInfo.outputPath("webgl-after-4s.png")});
 const first=await brightness(page,a),later=await brightness(page,b);
 console.log("WebGL luminance samples",JSON.stringify({first,later}));
 expect(first.visibleFraction).toBeGreaterThan(.035);
 expect(later.visibleFraction).toBeGreaterThan(.035);
 expect(later.brightFraction).toBeLessThan(.08);
 expect(later.brightFraction-first.brightFraction).toBeLessThan(.025);
 expect(errors).toEqual([]);
 const hero=await page.screenshot({path:testInfo.outputPath("webgl-hero.png")});
 await logPreview(page,hero,"WEBGL_AFTER_4S");
});
