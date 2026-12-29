import fs from "node:fs";
let badAssets=false;
for(const path of process.argv.slice(2)){
 const lhr=JSON.parse(fs.readFileSync(path,"utf8"));const a=lhr.audits;
 const metrics=Object.fromEntries(["first-contentful-paint","largest-contentful-paint","speed-index","total-blocking-time","cumulative-layout-shift","server-response-time","interactive"].map(key=>[key,a[key]?.numericValue??null]));
 const failedAssets=(a["network-requests"]?.details?.items??[]).filter(item=>item.url?.includes("/assets/")&&item.statusCode>=400);
 if(failedAssets.length){badAssets=true;console.error("HYFE_ASSET_FAILURE "+JSON.stringify(failedAssets.map(item=>({url:item.url,status:item.statusCode}))));}
 const scores=Object.fromEntries(Object.entries(lhr.categories).map(([key,v])=>[key,Math.round(v.score*100)]));
 const failures=Object.entries(a).filter(([,v])=>v.score!==null&&v.score<1).map(([id,v])=>({id,score:v.score,display:v.displayValue??"",summary:(Array.isArray(v.details?.items)?v.details.items:[]).slice(0,4).map(i=>({url:i.url??i.source?.url??i.node?.selector??null,wastedMs:i.wastedMs??null,wastedBytes:i.wastedBytes??null,totalBytes:i.totalBytes??null,node:i.node?.snippet??null}))}));
 console.log("HYFE_LIGHTHOUSE "+JSON.stringify({path,url:lhr.finalDisplayedUrl,version:lhr.lighthouseVersion,scores,metrics,failures}));
}

if(badAssets)process.exitCode=1;
