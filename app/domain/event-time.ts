/** Wall-clock inputs are explicitly tied to the event's named timezone.
 * Persist only UTC instants; never interpret a datetime-local in the host zone. */
export const scheduleFields=["registration_opens_at","registration_closes_at","starts_at","submission_deadline","ends_at"] as const;
export type ScheduleField=typeof scheduleFields[number];
export const scheduleLabels:Record<ScheduleField,string>={registration_opens_at:"Registration opens",registration_closes_at:"Registration closes",starts_at:"Event starts",submission_deadline:"Projects due",ends_at:"Event ends"};
export function isEventZone(zone:unknown):zone is string{
 if(typeof zone!=="string"||!(/^[A-Za-z][A-Za-z0-9_+./-]{0,79}$/).test(zone))return false;
 try{new Intl.DateTimeFormat("en",{timeZone:zone}).format(0);return true;}catch{return false;}
}
export function displayEventZone(zone:unknown){return isEventZone(zone)?zone:"UTC";}
const localPattern=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/;
function wallMillis(value:string):number|null{
 const m=localPattern.exec(value);if(!m)return null;
 const year=Number(m[1]),month=Number(m[2]),day=Number(m[3]),hour=Number(m[4]),minute=Number(m[5]),second=Number(m[6]??0),ms=Number((m[7]??"").padEnd(3,"0"));
 if(year<1900||month<1||month>12||day<1||day>31||hour>23||minute>59||second>59)return null;
 const t=Date.UTC(year,month-1,day,hour,minute,second,ms),d=new Date(t);
 return d.getUTCFullYear()===year&&d.getUTCMonth()===month-1&&d.getUTCDate()===day?t:null;
}
function formatter(zone:string){return new Intl.DateTimeFormat("en-GB",{timeZone:zone,calendar:"gregory",numberingSystem:"latn",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});}
function wallAt(fmt:Intl.DateTimeFormat,t:number){
 const p=Object.fromEntries(fmt.formatToParts(t).map(x=>[x.type,x.value]));
 return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;
}
export type LocalTimeResult={ok:true;iso:string}|{ok:false;error:string};
export function eventLocalToInstant(value:string,zone:string):LocalTimeResult{
 const target=wallMillis(value);if(target===null)return {ok:false,error:"Enter a valid calendar date and time."};
 if(!isEventZone(zone))return {ok:false,error:"Choose a valid named timezone, such as Asia/Kolkata."};
 if(zone==="UTC")return {ok:true,iso:new Date(target).toISOString()};
 const fmt=formatter(zone),candidates=new Set<number>(),offsets=new Set<number>();
 const ms=((target%1000)+1000)%1000,whole=target-ms;
 // Capture both offsets near a clock transition, including half-hour changes.
 // Each candidate must round-trip exactly; never guess in a gap or overlap.
 for(let hours=-36;hours<=36;hours+=6){const sample=whole+hours*3600000;const local=wallMillis(wallAt(fmt,sample));if(local!==null)offsets.add(local-sample);}
 const wanted=new Date(whole).toISOString().slice(0,19);
 for(const offset of offsets){const candidate=whole-offset;if(wallAt(fmt,candidate)===wanted)candidates.add(candidate+ms);}
 if(candidates.size===0)return {ok:false,error:"That local time does not exist because the clocks move forward. Choose another time."};
 if(candidates.size>1)return {ok:false,error:"That local time occurs twice because the clocks move back. Choose an unambiguous time."};
 return {ok:true,iso:new Date([...candidates][0]).toISOString()};
}
export function eventLocalInput(instant:string|null|undefined,zone:unknown){
 const t=instant?Date.parse(instant):NaN;if(!Number.isFinite(t))return "";
 const local=wallAt(formatter(displayEventZone(zone)),t),ms=new Date(t).getUTCMilliseconds();
 return ms?local+"."+String(ms).padStart(3,"0"):local.endsWith(":00")?local.slice(0,16):local;
}
export function eventTimeLabel(instant:string|null|undefined,zone:unknown,withTime=true){
 const t=instant?Date.parse(instant):NaN;if(!Number.isFinite(t))return null;
 const tz=displayEventZone(zone);
 return new Intl.DateTimeFormat("en-GB",{timeZone:tz,year:"numeric",month:"short",day:"numeric",...(withTime?{hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZoneName:"shortOffset"}:{} )}).format(t);
}
export function normalizeEventSchedule(raw:Record<string,unknown>){
 const data={...raw},fieldErrors:Record<string,string[]>={};
 const zone=typeof raw.timezone==="string"?raw.timezone.trim():raw.timezone??"UTC";
 if(!isEventZone(zone))fieldErrors.timezone=["Choose a valid named timezone, such as Asia/Kolkata or UTC."];
 else data.timezone=zone;
 const local=raw.schedule_basis==="event-local";
 if(raw.schedule_basis!==undefined&&!local)fieldErrors.timezone=["Unknown schedule format. Reload the form and try again."];
 for(const field of scheduleFields){
  const value=raw[field];if(value===undefined||value===null||value===""){data[field]=null;continue;}
  if(typeof value!=="string"){fieldErrors[field]=["Enter a valid date and time."];continue;}
  if(!local&&/Z$/.test(value)){data[field]=value;continue;}
  if(local&&!isEventZone(zone))continue;
  // Legacy callers supplied UTC clock values; the new form opts into local time.
  const r=eventLocalToInstant(value,local?zone as string:"UTC");if(r.ok)data[field]=r.iso;else fieldErrors[field]=[r.error];
 }
 return {data,fieldErrors,ok:Object.keys(fieldErrors).length===0};
}
