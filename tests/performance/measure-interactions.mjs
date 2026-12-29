import {chromium} from 'playwright';
import {performance} from 'node:perf_hooks';
const browser=await chromium.launch({channel:'chrome',headless:true});
const out=[];
try{
 for(let i=0;i<3;i++){
  const context=await browser.newContext({viewport:{width:1365,height:900}});const page=await context.newPage();
  await page.goto('https://hyfe.mitul-kumar.workers.dev/',{waitUntil:'domcontentloaded'});
  await page.locator('.neon-landing[data-client-ready=yes]').waitFor();
  const nav=page.getByRole('link',{name:'Explore hackathons'}).first();await nav.scrollIntoViewIfNeeded();
  const before=performance.now();await nav.click();await page.getByRole('heading',{name:'Discover hackathons.'}).waitFor();const shell=performance.now()-before;
  await page.locator('.discovery-results:not([aria-busy=true]) .event-discovery-card,.discovery-results:not([aria-busy=true]) .discovery-empty').first().waitFor();const ready=performance.now()-before;
  const eventDoc=await page.evaluate(()=>({location:location.href,resourceCount:performance.getEntriesByType('resource').length,nav:performance.getEntriesByType('navigation').map(e=>({documentUrl:e.name,type:e.type,domInteractive:e.domInteractive,responseStart:e.responseStart}))[0]}));
  await page.goto('https://hyfe.mitul-kumar.workers.dev/',{waitUntil:'domcontentloaded'});await page.locator('.neon-landing[data-client-ready=yes]').waitFor();const demo=page.getByRole('button',{name:'Register in example'});await demo.scrollIntoViewIfNeeded();const local=performance.now();await demo.click();await page.getByRole('heading',{name:'Get your team together.'}).waitFor();const click=performance.now()-local;
  console.log('HYFE_INTERACTION '+JSON.stringify({sample:i+1,clickToEventShellMs:Math.round(shell),clickToEventResultsMs:Math.round(ready),localDemoClickMs:Math.round(click),eventDoc}));out.push({shell,ready,click});await context.close();
 }
}finally{await browser.close()}
