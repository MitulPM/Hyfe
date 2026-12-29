import {useEffect,useRef,useState} from "react";

export type ClockBoundary=number|string|null|undefined;
type EventClockFields={
 registration_opens_at?:string|null;
 registration_closes_at?:string|null;
 starts_at?:string|null;
 submission_deadline?:string|null;
 ends_at?:string|null;
};
export function eventClockBoundaries(events:readonly EventClockFields[]):ClockBoundary[]{
 return events.flatMap(e=>[e.registration_opens_at,e.registration_closes_at,e.starts_at,e.submission_deadline,e.ends_at]);
}
const refreshMs=30_000;
function boundaryInstant(value:ClockBoundary){
 const ms=typeof value==="number"?value:typeof value==="string"?Date.parse(value):NaN;
 return Number.isFinite(ms)?ms:null;
}
/** Known boundaries need at most one foreground timer. One millisecond after
 * the boundary covers inclusive submission deadlines as well as strict expiry. */
export function nextClockDelay(now:number,boundaries:readonly number[]|undefined):number|null{
 if(boundaries===undefined)return refreshMs;
 const next=boundaries.find(value=>value>=now);
 return next===undefined?null:Math.min(refreshMs,Math.max(1,Math.ceil(next-now)+1));
}
export function elapsedServerClock(serverNow:number,elapsed:number):number{
 return serverNow+Math.max(0,Math.floor(elapsed));
}
/** A loader clock is the only initial timestamp, including SSR and hydration.
 * The browser estimates elapsed time monotonically, never from its wall clock.
 * This is presentation only: every mutation still uses database authorization
 * and current server time. No background polling or request-key resets. */
export function useServerClock(serverNow:number,boundaries?:readonly ClockBoundary[]):number{
 if(!Number.isFinite(serverNow))throw new Error("Missing loader clock timestamp.");
 const key=boundaries===undefined?null:boundaries.flatMap(value=>{const instant=boundaryInstant(value);return instant===null?[]:[instant]}).sort((a,b)=>a-b).join(",");
 const [snapshot,setSnapshot]=useState<{base:number;now:number}|null>(null);
 const anchor=useRef<{base:number;started:number}|null>(null);
 useEffect(()=>{
  const values=key===null?undefined:key===""?[]:key.split(",").map(Number);
  if(anchor.current?.base!==serverNow)anchor.current={base:serverNow,started:performance.now()};
  const started=anchor.current.started;
  let timer:number|undefined;
  const current=()=>elapsedServerClock(serverNow,performance.now()-started);
  const clear=()=>{if(timer!==undefined){window.clearTimeout(timer);timer=undefined;}};
  const visible=()=>document.visibilityState==="visible";
  const schedule=()=>{
   clear();
   if(!visible())return;
   const delay=nextClockDelay(current(),values);
   if(delay!==null)timer=window.setTimeout(update,delay);
  };
  const update=()=>{
   clear();
   if(!visible())return;
   const now=current();
   setSnapshot({base:serverNow,now});
   schedule();
  };
  // Schedule, do not update state synchronously in an effect. The first
  // hydrated paint remains the same as the server-rendered document.
  schedule();
  window.addEventListener("focus",update);
  document.addEventListener("visibilitychange",update);
  return()=>{clear();window.removeEventListener("focus",update);document.removeEventListener("visibilitychange",update)};
 },[serverNow,key]);
 return snapshot!==null&&snapshot.base===serverNow?snapshot.now:serverNow;
}
