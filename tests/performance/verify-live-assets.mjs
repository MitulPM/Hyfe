// Detect deployment propagation failures before treating Lighthouse scores
// as a valid measurement. Never qualify a document whose linked JS/CSS is missing.
const origin="https://hyfe.mitul-kumar.workers.dev";
const paths=["/","/login","/events"];
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function sample(){
 const all=await Promise.all(paths.map(async path=>{
  const response=await fetch(origin+path,{cache:"no-store",signal:AbortSignal.timeout(10_000),headers:{"Cache-Control":"no-cache"}});
  if(!response.ok)throw Error(path+" returned "+response.status);
  const html=await response.text(),assets=[...new Set([...html.matchAll(/(?:href|src)=["']([^"']*\/assets\/[^"']+)["']/g)].map(m=>new URL(m[1],origin).href))].filter(url=>url.startsWith(origin+"/assets/"));
  if(!assets.some(url=>url.endsWith(".css")))throw Error(path+" has no stylesheet asset");
  if(path!=="/login"&&!assets.some(url=>/\.js$/.test(url)))throw Error(path+" has no script asset");
  return {path,assets:assets.sort()};
 }));
 const distinct=[...new Set(all.flatMap(x=>x.assets))];
 await Promise.all(distinct.map(async url=>{
  const r=await fetch(url,{method:"HEAD",cache:"no-store",signal:AbortSignal.timeout(10_000)});const content=r.headers.get("content-type")??"";
  if(!r.ok||content.includes("text/html")||(/\.css$/.test(url)&&!content.includes("text/css"))||(/\.js$/.test(url)&&!/(javascript|ecmascript)/i.test(content)))throw Error(new URL(url).pathname+" "+r.status+" "+content);
 }));
 console.log("HYFE_ASSET_CHECK coherent "+distinct.length+" unique versioned assets");
 return JSON.stringify(all);
}
// Worker version propagation can briefly pair a current document with an older
// asset manifest. A wider recovery window does not weaken the acceptance bar:
// require three identical, complete asset sets, reset on any missing asset, and
// never report Lighthouse for a failed convergence. Healthy runs stop early.
let previous=null,failed=0,consecutive=0;
const deadline=Date.now()+150_000;
while(Date.now()<deadline){
 try{
  const current=await sample();
  consecutive=previous===current?consecutive+1:1;previous=current;
  console.log("HYFE_ASSET_CHECK stable samples="+consecutive+"/3");
  if(consecutive===3){console.log("HYFE_ASSET_CHECK stable consecutive production manifests; observed transient failures="+failed);process.exit(0)}
 }catch(e){failed++;previous=null;consecutive=0;console.log("HYFE_ASSET_CHECK transient: "+e.message)}
 await delay(5000);
}
console.error("Production asset coherence did not stabilize; abort measurement.");process.exit(1);
