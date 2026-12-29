import {eventTimeLabel} from "./event-time";
export type LifecycleEvent={id:string;title:string;starts_at:string|null;ends_at:string|null;published_at:string|null;cancelled_at:string|null;registration_opens_at?:string|null;registration_closes_at?:string|null;submission_deadline?:string|null;judging_enabled?:boolean};
export type EventMilestone={label:string;date:string|null;state:"done"|"active"|"upcoming"|"unknown"};
const instant=(v:string|null|undefined)=>v&&Number.isFinite(Date.parse(v))?Date.parse(v):null;
export function eventPhase(e:LifecycleEvent,now:number){
 if(e.cancelled_at)return "Cancelled";
 if(!e.published_at)return "Draft";
 const ends=instant(e.ends_at),starts=instant(e.starts_at),opens=instant(e.registration_opens_at),closes=instant(e.registration_closes_at),submission=instant(e.submission_deadline);
 if(ends!==null&&now>=ends)return "Event ended";
 if(submission!==null&&now>=submission)return e.judging_enabled?"Submissions closed · judging":"Submissions closed";
 if(starts!==null&&now>=starts)return "Event in progress";
 if(opens!==null&&closes!==null&&now>=opens&&now<closes)return "Registration open";
 if(closes!==null&&now>=closes)return "Registration closed";
 return "Published";
}
export function chooseFocus<T extends LifecycleEvent>(events:T[],now:number):T|undefined{
 const relevant=(e:T)=>{const dates=[instant(e.submission_deadline),instant(e.starts_at),instant(e.ends_at)].filter((x):x is number=>x!==null&&x>=now);return dates.length?Math.min(...dates):Infinity;};
 return events.filter(e=>!!e.published_at&&!e.cancelled_at&&(instant(e.ends_at)===null||instant(e.ends_at)!>now)).sort((a,b)=>{const x=relevant(a),y=relevant(b);return x===y?a.id.localeCompare(b.id):x-y;})[0];
}
export function eventMilestones(e:LifecycleEvent,now:number):EventMilestone[]{
 const rows=[{label:"Registration opens",date:e.registration_opens_at??null},{label:"Registration closes",date:e.registration_closes_at??null},{label:"Event starts",date:e.starts_at},{label:"Projects due",date:e.submission_deadline??null},{label:"Event ends",date:e.ends_at}];
 const next=rows.findIndex(r=>instant(r.date)!==null&&instant(r.date)!>now);
 return rows.map((r,i)=>({...r,state:instant(r.date)===null?"unknown":instant(r.date)!<=now?"done":i===next?"active":"upcoming"}));
}
export function formatMilestone(date:string|null,zone?:string|null){return eventTimeLabel(date,zone)??"Not set";}

/** Lifecycle display and eligibility use the same clock boundaries as the
 * underlying team/submission RPCs. Unknown data does not invite a write. */
export function teamFormationAvailable(event:LifecycleEvent,now:number){
 return !!event.published_at&&!event.cancelled_at&&(event.ends_at===null||(instant(event.ends_at)!==null&&instant(event.ends_at)!>now));
}
export function submissionWindowAvailable(event:Pick<LifecycleEvent,"published_at"|"cancelled_at"|"submission_deadline">,now:number){
 const deadline=instant(event.submission_deadline);
 return !!event.published_at&&!event.cancelled_at&&deadline!==null&&now<=deadline;
}
export function eventTrack(event:LifecycleEvent,now:number):"draft"|"active"|"history"{
 if(event.cancelled_at)return "history";
 if(!event.published_at)return "draft";
 const ends=instant(event.ends_at);
 return ends!==null&&ends<=now?"history":"active";
}
