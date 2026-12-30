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
  // Check local coordinates before the common perspective/float transform.
  // All four rays must have equal radial starts, correct directions and overlap
  // the corresponding glass edge, rather than rotating around offset grid items.
  const branches=await page.locator(".neon-fallback-space").evaluate(space=>{
   const cx=space.clientWidth/2,cy=space.clientHeight/2;
   return Array.from(space.querySelectorAll<HTMLElement>(".neon-fallback-ribbon")).map(el=>{
    const style=getComputedStyle(el),m=new DOMMatrix(style.transform);
    const origin=style.transformOrigin.split(" ").map(parseFloat);
    const start=new DOMPoint(0-origin[0],el.offsetHeight/2-origin[1],0).matrixTransform(m);
    const end=new DOMPoint(el.offsetWidth-origin[0],el.offsetHeight/2-origin[1],0).matrixTransform(m);
    const x=el.offsetLeft+origin[0]+start.x-cx,y=el.offsetTop+origin[1]+start.y-cy;
    return {x,y,length:Math.hypot(end.x-start.x,end.y-start.y),dx:end.x-start.x,dy:end.y-start.y,w:space.clientWidth,h:space.clientHeight};
   });
  });
  expect(branches).toHaveLength(4);
  for(let i=0;i<4;i++){
   const b=branches[i],angle=i*Math.PI/2;
   const ux=Math.cos(angle),uy=Math.sin(angle);
   expect(Math.abs(b.x*uy-b.y*ux)).toBeLessThan(2);
   expect(Math.abs(b.dx*uy-b.dy*ux)).toBeLessThan(2);
   expect(b.x*ux+b.y*uy).toBeGreaterThan(b.w*.30);
   expect(b.x*ux+b.y*uy).toBeLessThan((i%2===0?b.w:b.h*.86)/2-2);
   expect(Math.abs(Math.hypot(b.x,b.y)-Math.hypot(branches[0].x,branches[0].y))).toBeLessThan(2);
   expect(Math.abs(b.length-branches[0].length)).toBeLessThan(2);
  }
  if(viewport.name==="desktop")await logPreview(page,await page.screenshot(),"ALIGNED_DESKTOP");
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
 // Ambient glass light plays naturally, even on systems requesting
 // reduced motion. Spatial movement elsewhere remains disabled.
 await expect(page.getByRole("link",{name:"Explore hackathons"}).first()).toBeVisible();
 await expect(page.getByRole("button",{name:"Pause light"})).toBeVisible();
 const reflection=page.locator(".neon-fallback-layer>span").last();
 expect(await reflection.evaluate(el=>getComputedStyle(el).animationName)).toBe("neon-glass-light");
 expect(await page.locator(".neon-fallback-core").evaluate(el=>getComputedStyle(el).animationName)).toBe("neon-core-light");
 expect(await page.locator(".neon-fallback-ribbon").first().evaluate(el=>getComputedStyle(el,"::after").animationName)).toBe("neon-ray-light");
 expect(await page.locator(".neon-fallback-space").evaluate(el=>getComputedStyle(el).animationName)).toBe("none");
 expect(await page.locator(".neon-track-wire").first().evaluate(el=>getComputedStyle(el,"::after").animationName)).toBe("none");
 const first=await reflection.evaluate(el=>getComputedStyle(el).transform);
 await expect.poll(()=>reflection.evaluate(el=>getComputedStyle(el).transform)).not.toBe(first);
 await page.getByRole("button",{name:"Pause light"}).press("Enter");
 const play=page.getByRole("button",{name:"Play light"});
 await expect(play).toBeVisible();
 expect(await reflection.evaluate(el=>getComputedStyle(el).animationPlayState)).toBe("paused");
 // Firefox can expose the CSS pause declaration before its compositor
 // finishes the pending animation pause. Wait for that real transition.
 await expect.poll(()=>reflection.evaluate(el=>el.getAnimations().length===1&&el.getAnimations().every(a=>!a.pending&&a.playState==="paused"))).toBe(true);
 const held=await reflection.evaluate(async el=>{
  await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
  return {transform:getComputedStyle(el).transform,time:el.getAnimations()[0].currentTime};
 });
 await page.waitForTimeout(250);
 expect(await reflection.evaluate(el=>({transform:getComputedStyle(el).transform,time:el.getAnimations()[0].currentTime}))).toEqual(held);
 await play.press("Enter");
 await expect.poll(()=>reflection.evaluate(el=>getComputedStyle(el).transform)).not.toBe(held.transform);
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
test("owner-selected first sculpture persists after hydration and four seconds",async({page},testInfo)=>{
 await page.setViewportSize({width:1200,height:800});
 const graphicsRequests:string[]=[];
 page.on("request",request=>{if(/hero-circuit|three[.-]/i.test(request.url()))graphicsRequests.push(request.url())});
 await ready(page);
 const scene=page.locator(".neon-scene");
 await expect(scene).toHaveAttribute("data-renderer","css");
 await expect(scene.locator(".neon-fallback-layer")).toHaveCount(4);
 await expect(scene.locator("canvas,img")).toHaveCount(0);
 const first=await scene.screenshot({path:testInfo.outputPath("sculpture-start.png")});
 await page.waitForTimeout(4000); // user saw an unwanted change after this interval
 await expect(scene).toHaveAttribute("data-renderer","css");
 await expect(scene.locator(".neon-fallback-layer")).toHaveCount(4);
 await expect(scene.locator("canvas,img")).toHaveCount(0);
 const later=await scene.screenshot({path:testInfo.outputPath("sculpture-after-4s.png")});
 const a=await brightness(page,first),b=await brightness(page,later);
 console.log("CSS sculpture luminance samples",JSON.stringify({first:a,later:b}));
 expect(a.visibleFraction).toBeGreaterThan(.035);
 expect(b.visibleFraction).toBeGreaterThan(.035);
 expect(b.brightFraction).toBeLessThan(.08);
 expect(b.brightFraction-a.brightFraction).toBeLessThan(.025);
 expect(graphicsRequests).toEqual([]);
 const bounds=await scene.boundingBox();if(!bounds)throw new Error("Missing sculpture bounds");
 await page.mouse.move(bounds.x+bounds.width*.7,bounds.y+bounds.height*.5);
 await expect.poll(()=>scene.evaluate(el=>(el as HTMLElement).style.getPropertyValue("--scene-pointer-x"))).not.toBe("");
 const hero=await page.screenshot({path:testInfo.outputPath("owner-selected-hero.png")});
 await logPreview(page,hero,"CSS_AFTER_4S");
});

// Isolate the moving light from the existing sculpture transform. Seek two
// genuine CSS animation phases without replacing geometry or its renderer.
test("glass light travels across the sculpture without washing it out",async({page},testInfo)=>{
 await page.setViewportSize({width:1280,height:800});
 await ready(page);
 const scene=page.locator(".neon-scene");
 const light=scene.locator(".neon-fallback-layer>span").last();
 await expect.poll(()=>light.evaluate(el=>getComputedStyle(el).animationPlayState)).toBe("running");
 const initial=await light.evaluate(el=>getComputedStyle(el).transform);
 await expect.poll(()=>light.evaluate(el=>getComputedStyle(el).transform)).not.toBe(initial);
 await page.getByRole("button",{name:"Pause motion"}).press("Enter");
 await expect.poll(()=>light.evaluate(el=>getComputedStyle(el).animationPlayState)).toBe("paused");
 expect(await scene.locator(".neon-fallback-core").evaluate(el=>getComputedStyle(el).animationPlayState)).toBe("paused");
 await expect.poll(()=>light.evaluate(el=>el.getAnimations().length===1&&el.getAnimations().every(a=>!a.pending&&a.playState==="paused"))).toBe(true);
 const frozen=await light.evaluate(async el=>{
  await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
  return {transform:getComputedStyle(el).transform,time:el.getAnimations()[0].currentTime};
 });
 await page.waitForTimeout(350);
 expect(await light.evaluate(el=>({transform:getComputedStyle(el).transform,time:el.getAnimations()[0].currentTime}))).toEqual(frozen);
 await page.getByRole("button",{name:"Resume motion"}).press("Enter");
 await expect.poll(()=>light.evaluate(el=>getComputedStyle(el).animationPlayState)).toBe("running");
 const seek=async(ms:number)=>scene.evaluate((el,time)=>{
  const animations=el.getAnimations({subtree:true});
  const lighting=animations.filter(a=>a instanceof CSSAnimation&&/^neon-(glass|ray|core)-light$/.test(a.animationName));
  for(const a of animations){a.pause();a.currentTime=lighting.includes(a)?time:0;}
  return lighting.length;
 },ms);
 expect(await seek(9600)).toBe(9);
 const left=await scene.screenshot({path:testInfo.outputPath("moving-light-left.png")});
 await logPreview(page,await page.screenshot(),"LIGHT_LEFT");
 await seek(3840);
 const right=await scene.screenshot({path:testInfo.outputPath("moving-light-right.png")});
 await logPreview(page,await page.screenshot(),"LIGHT_RIGHT");
 const a=await brightness(page,left),b=await brightness(page,right);
 const changed=await page.evaluate(async([first,second])=>{
  async function pixels(encoded:string){
   const img=new Image();img.src="data:image/png;base64,"+encoded;await img.decode();
   const c=document.createElement("canvas");c.width=img.width;c.height=img.height;
   const ctx=c.getContext("2d")!;ctx.drawImage(img,0,0);return ctx.getImageData(0,0,c.width,c.height).data;
  }
  const x=await pixels(first),y=await pixels(second);let changed=0;
  for(let i=0;i<x.length;i+=4)if(Math.abs(x[i+1]-y[i+1])>12)changed++;
  return changed/(x.length/4);
 },[left.toString("base64"),right.toString("base64")]);
 console.log("Glass light phase quality",JSON.stringify({left:a,right:b,changed}));
 expect(changed).toBeGreaterThan(.012);
 expect(Math.max(a.brightFraction,b.brightFraction)).toBeLessThan(.02);
 expect(Math.abs(a.mean-b.mean)).toBeLessThan(8);
 const angles:number[]=[];
 for(const time of [3840,6560,9600,12480]){
  await seek(time);
  const angle=await light.evaluate(el=>{const m=new DOMMatrix(getComputedStyle(el).transform);return Math.atan2(m.b,m.a)*180/Math.PI;});
  angles.push(angle);
  const sample=await brightness(page,await scene.screenshot());
  expect(sample.brightFraction).toBeLessThan(.02);
 }
 expect(Math.max(...angles)-Math.min(...angles)).toBeGreaterThan(20);
 expect(angles.some(a=>a>8)).toBeTruthy();
 expect(angles.some(a=>a< -7)).toBeTruthy();
 console.log("Cinematic reflection angles",JSON.stringify(angles));
 // The loop is a moving seam now, rather than a visible stationary hold.
 const seam:number[]=[];
 for(const time of [15840,0,160]){
  await seek(time);
  seam.push(await light.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).e));
 }
 expect(seam[1]-seam[0]).toBeGreaterThan(.5);
 expect(seam[2]-seam[1]).toBeGreaterThan(.5);
 expect(Math.abs((seam[1]-seam[0])-(seam[2]-seam[1]))).toBeLessThan(2);
 console.log("Continuous reflection seam",JSON.stringify(seam));
 // Let the real browser cross a cycle boundary; the next angles and travel
 // are regenerated by the live scene, without replacing its DOM.
 const previous=await scene.evaluate(el=>Array.from((el as HTMLElement).style).filter(k=>k.startsWith("--light-")).map(k=>(el as HTMLElement).style.getPropertyValue(k)).join("|"));
 expect(previous.split("|")).toHaveLength(10);
 await seek(15900);
 await light.evaluate(el=>{const a=el.getAnimations().find(a=>a instanceof CSSAnimation&&a.animationName==="neon-glass-light");if(!a)throw new Error("Missing glass light");a.play();});
 await expect.poll(()=>scene.evaluate(el=>Array.from((el as HTMLElement).style).filter(k=>k.startsWith("--light-")).map(k=>(el as HTMLElement).style.getPropertyValue(k)).join("|"))).not.toBe(previous);
});

test("production Worker serves four native sign-in routes and protects private entries without auth",async({page})=>{
 for(const [mode,home] of [["participant","/app"],["organizer","/organize"],["recruiter","/recruit"],["sponsor","/sponsor"]]){
  await page.goto(home);
  await expect(page).toHaveURL(new RegExp("/login/"+mode+"$"));
  await expect(page.getByRole("heading",{name:new RegExp(mode+" sign in","i")})).toBeVisible();
  await expect(page.getByRole("link",{name:"Continue with Google"})).toHaveAttribute("href","/auth/login?mode="+mode);
  expect(await page.locator('script[type="module"]').count()).toBe(0);
 }
 await page.setViewportSize({width:390,height:844});
 await page.getByRole("link",{name:"Participant",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Participant sign in."})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("native sign-in loads only its entry styles, without hydration or workspace payload",async({browser,baseURL})=>{
 const context=await browser.newContext({baseURL,javaScriptEnabled:false,viewport:{width:390,height:844}});
 try{
  const page=await context.newPage();
  await page.goto("/login");
  await expect(page.getByRole("heading",{name:"Welcome to Hyfe."})).toBeVisible();
  await expect(page.getByRole("link",{name:"Continue with Google"})).toHaveCSS("display","inline-flex");
  expect(await page.locator("script").count()).toBe(0);
  const links=await page.locator('link[rel="stylesheet"]').evaluateAll(elements=>elements.map(element=>(element as HTMLLinkElement).href));
  const styles=await Promise.all(links.map(async url=>{
   const response=await page.request.get(url);
   expect(response.ok()).toBeTruthy();
   return {url,content:await response.text()};
  }));
  expect(styles.some(style=>style.content.includes(".sign-in-page"))).toBeTruthy();
  expect(styles.some(style=>style.content.includes(".workspace-sidebar"))).toBeFalsy();
  const routeStyles=styles.filter(style=>!new URL(style.url).pathname.split("/").pop()?.startsWith("root-"));
  expect(routeStyles.length).toBeGreaterThan(0);
  expect(routeStyles.reduce((bytes,style)=>bytes+Buffer.byteLength(style.content),0)).toBeLessThan(10*1024);
  await page.getByRole("link",{name:"Organizer",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Organizer sign in."})).toBeVisible();
  await expect(page.getByRole("link",{name:"Continue with Google"})).toHaveAttribute("href","/auth/login?mode=organizer");
  await expect(page.getByRole("link",{name:"Organizer",exact:true})).toHaveAttribute("aria-current","page");
 }finally{await context.close();}
});

test("ordinary missing route offers accessible recovery without raw exception details",async({page})=>{
 await page.setViewportSize({width:375,height:812});
 const response=await page.goto("/unknown-hyfe-recovery-test-route");expect(response?.status()).toBe(404);
 await expect(page.getByRole("heading",{name:"This page isn’t available"})).toBeVisible();
 await expect(page.getByRole("link",{name:"Go to Hyfe",exact:true})).toHaveAttribute("href","/");
 await expect(page.getByRole("link",{name:"Contact support",exact:true})).toHaveAttribute("href","/support");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
 await page.getByRole("link",{name:"Go to Hyfe",exact:true}).click();await expect(page.getByRole("heading",{level:1})).toContainText("The hackathon");
});

test("anonymous social crawlers receive share metadata and a decodable image without JavaScript", async ({request,page})=>{
 const response=await request.get("/",{headers:{"User-Agent":"LinkedInBot/1.0 (+http://www.linkedin.com)"}});
 expect(response.ok()).toBeTruthy();
 const html=await response.text();
 const head=html.split("</head>")[0];
 const expected={
  "og:title":"Hyfe — The hackathon starts here",
  "og:description":"One workspace for the entire hackathon journey.",
  "og:url":"https://hyfe.mitul-kumar.workers.dev/",
  "og:image":"https://hyfe.mitul-kumar.workers.dev/hyfe-social.jpg",
  "og:image:type":"image/jpeg",
  "og:image:width":"1200",
  "og:image:height":"627",
 };
 for(const [key,value] of Object.entries(expected))expect(head).toContain('property="'+key+'" content="'+value+'"');
 const img=await request.get("/hyfe-social.jpg",{headers:{"User-Agent":"LinkedInBot/1.0 (+http://www.linkedin.com)"}});
 expect(img.ok()).toBeTruthy();
 expect(img.headers()["content-type"]).toContain("image/jpeg");
 const bytes=await img.body();
 expect(bytes.length).toBeLessThan(500_000);
 expect(await page.evaluate(async data=>{
  const image=new Image();image.src="data:image/jpeg;base64,"+data;await image.decode();return [image.naturalWidth,image.naturalHeight];
 },bytes.toString("base64"))).toEqual([1200,627]);
});
