import {parseMode,type WorkspaceMode} from "./workspace-mode";
export const discoveryPageSize=20;
export type EventFormat=""|"online"|"in_person"|"hybrid";
export type EventWindow=""|"open"|"upcoming"|"past";
export type DiscoveryFilters={q:string;city:string;mode:EventFormat;window:EventWindow;page:number;workspace:WorkspaceMode|null};
export function boundedPage(raw:unknown){const n=typeof raw==="string"&&/^\d{1,5}$/.test(raw)?Number(raw):1;return Math.min(500,Math.max(n,1));}
const clean=(value:string|null)=>value?.trim().slice(0,100)??"";
export function parseDiscovery(params:URLSearchParams):DiscoveryFilters{
 const mode=params.get("mode"),window=params.get("window");
 return {q:clean(params.get("q")),city:clean(params.get("city")),mode:mode==="online"||mode==="in_person"||mode==="hybrid"?mode:"",window:window==="open"||window==="upcoming"||window==="past"?window:"",page:boundedPage(params.get("page")),workspace:parseMode(params.get("workspace"))};
}
export function discoveryHref(f:DiscoveryFilters,page=f.page){
 const p=new URLSearchParams();
 for(const [k,v] of Object.entries({q:f.q,city:f.city,mode:f.mode,window:f.window,workspace:f.workspace}))if(v)p.set(k,v);
 if(page>1)p.set("page",String(page));
 return "/events"+(p.size?"?"+p:"");
}
export function literalLike(value:string){return "%"+value.replace(/[\\%_]/g,c=>"\\"+c)+"%";}
export function registrationWindow(e:{registration_opens_at?:string|null;registration_closes_at?:string|null;ends_at?:string|null},now:number){
 if(e.ends_at&&Date.parse(e.ends_at)<=now)return "Event ended";
 if(!e.registration_opens_at||!e.registration_closes_at)return "Registration dates pending";
 if(Date.parse(e.registration_closes_at)<=now)return "Registration closed";
 if(Date.parse(e.registration_opens_at)>now)return "Registration opens soon";
 return "Registration open";
}
