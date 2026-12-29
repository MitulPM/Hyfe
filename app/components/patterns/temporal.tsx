import type {ReactNode} from "react";
import {Link,type To} from "react-router";
import {displayEventZone,eventTimeLabel} from "../../domain/event-time";
import "./patterns.css";

/** Only an offset-qualified instant may be displayed as a timestamp.
 * Date-only values have a separate representation to prevent zone shifts. */
export function parseInstant(value:string|null|undefined):number|null{
 if(!value||!/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}(?::?\d{2})?)$/i.test(value)||!dateOnlyLabel(value.slice(0,10)))return null;
 const [hour,minute,second]=value.slice(11,19).match(/^([0-9]{2}):([0-9]{2})(?::([0-9]{2}))?/)?.slice(1).map(Number)??[];
 if(hour>23||minute>59||(Number.isFinite(second)&&second>59))return null;
 const normalized=/[+-]\d{2}$/.test(value)?value+":00":value;
 const result=Date.parse(normalized);return Number.isFinite(result)?result:null;
}
export function relativeTimeLabel(instant:number,serverNow:number):string|null{
 if(!Number.isFinite(instant)||!Number.isFinite(serverNow))return null;
 const delta=instant-serverNow,abs=Math.abs(delta);
 if(abs<60000)return delta===0?"Now":delta<0?"Less than 1 minute ago":"In less than 1 minute";
 const unit: Intl.RelativeTimeFormatUnit=abs<3600000?"minute":abs<86400000?"hour":"day";
 const scale=unit==="minute"?60000:unit==="hour"?3600000:86400000;
 const value=Math.round(abs/scale)*(delta<0?-1:1);
 return new Intl.RelativeTimeFormat("en-GB",{numeric:"always"}).format(value,unit);
}
export function DateTime({value,zone="UTC",withTime=true,serverNow,fallback="Not available"}:{value:string|null|undefined;zone?:string;withTime?:boolean;serverNow?:number;fallback?:ReactNode}){
 const instant=parseInstant(value);if(instant===null)return <span className="hyfe-pattern-muted">{fallback}</span>;
 const iso=new Date(instant).toISOString(),resolved=displayEventZone(zone),label=eventTimeLabel(iso,resolved,withTime);
 const relative=serverNow===undefined?null:relativeTimeLabel(instant,serverNow);
 return <span className="hyfe-pattern-datetime"><time dateTime={iso}>{resolved==="UTC"?label?.replace(/GMT(?:\+0(?::00)?)?\b/,"UTC"):label}{resolved!=="UTC"&&<span className="hyfe-pattern-zone"> · {resolved}</span>}</time>{relative&&<small className="hyfe-pattern-muted">{relative}</small>}</span>;
}
export function dateOnlyLabel(value:string|null|undefined):string|null{
 if(!value||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const time=Date.parse(value+"T00:00:00Z");if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==value)return null;
 return new Intl.DateTimeFormat("en-GB",{year:"numeric",month:"short",day:"numeric",timeZone:"UTC",calendar:"gregory",numberingSystem:"latn"}).format(time);
}
export function DateOnly({value,fallback="Not available"}:{value:string|null|undefined;fallback?:ReactNode}){
 const label=dateOnlyLabel(value);return label?<time dateTime={value!}>{label}</time>:<span className="hyfe-pattern-muted">{fallback}</span>;
}
export function formatDuration(seconds:number|null|undefined):string|null{
 if(typeof seconds!=="number"||!Number.isFinite(seconds)||seconds<0)return null;
 if(seconds>0&&seconds<1)return "<1 sec";
 const n=Math.floor(seconds),days=Math.floor(n/86400),hours=Math.floor(n%86400/3600),minutes=Math.floor(n%3600/60),remainder=n%60;
 return [days&&days+" d",hours&&hours+" hr",minutes&&minutes+" min",remainder&&remainder+" sec"].filter(Boolean).join(" ")||"0 sec";
}
export type AgendaItem={id:string;label:ReactNode;start:string|null;end?:string|null;zone?:string;status?:ReactNode;detail?:ReactNode;to?:To};
export function Agenda({items,label="Agenda",empty,serverNow}:{items:readonly AgendaItem[];label?:string;empty?:ReactNode;serverNow?:number}){
 if(!items.length)return <>{empty}</>;
 return <ol className="hyfe-pattern-agenda" aria-label={label}>{items.map(item=><li key={item.id}><div className="hyfe-pattern-agenda-time"><DateTime value={item.start} zone={item.zone} serverNow={serverNow}/>{item.end!==undefined&&<span className="hyfe-pattern-agenda-end">To <DateTime value={item.end} zone={item.zone}/></span>}</div><div className="hyfe-pattern-agenda-content">{item.to!==undefined?<Link to={item.to}>{item.label}</Link>:<strong>{item.label}</strong>}{item.detail&&<div className="hyfe-pattern-muted">{item.detail}</div>}</div>{item.status&&<span className="hyfe-pattern-agenda-status">{item.status}</span>}</li>)}</ol>;
}
export type TimelineItem={id:string;label:ReactNode;instant?:string|null;zone?:string;state?:"done"|"active"|"upcoming"|"unknown";stateLabel?:ReactNode;detail?:ReactNode;to?:To};
/** The supplied order and status are authoritative. Dates do not infer recorded completion. */
export function Timeline({items,label="Timeline",empty}:{items:readonly TimelineItem[];label?:string;empty?:ReactNode}){
 if(!items.length)return <>{empty}</>;
 return <ol className="hyfe-pattern-timeline" aria-label={label}>{items.map(item=><li key={item.id} data-state={item.state??"unknown"}><span className="hyfe-pattern-timeline-mark" aria-hidden="true"/><div>{item.to!==undefined?<Link to={item.to}>{item.label}</Link>:<strong>{item.label}</strong>}
 {item.instant!==undefined&&<div><DateTime value={item.instant} zone={item.zone}/></div>}
 {item.state&&(item.stateLabel??({done:"Complete",active:"Current",upcoming:"Upcoming",unknown:"Unknown"}[item.state]))&&<span className="hyfe-pattern-muted">{item.stateLabel??({done:"Complete",active:"Current",upcoming:"Upcoming",unknown:"Unknown"}[item.state])}</span>}
 {item.detail&&<div className="hyfe-pattern-muted">{item.detail}</div>}</div></li>)}</ol>;
}
