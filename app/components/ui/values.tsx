import type {ReactNode} from "react";
import {isEventZone,eventTimeLabel} from "../../domain/event-time";
import {cn} from "../../lib/utils";
import "./carbon-primitives.css";

/** A known zero is data. Unknown, partial and irrelevant are distinct. */
export type ValueState<T>={kind:"known";value:T}|{kind:"partial";value:T;coverage:string}|{kind:"unavailable";reason?:string}|{kind:"notApplicable";reason?:string};
export function Value<T>({state,format,className}:{state:ValueState<T>;format:(value:T)=>ReactNode;className?:string}){
 return <span className={cn("carbon-value",className)} data-kind={state.kind}>{state.kind==="known"||state.kind==="partial"?<>{format(state.value)}{state.kind==="partial"&&<span className="carbon-value-context">Partial · {state.coverage}</span>}</>:<><span>{state.kind==="unavailable"?"Unavailable":"Not applicable"}</span>{state.reason&&<span className="carbon-value-context">{state.reason}</span>}</>}</span>;
}
function validateState<T>(state:ValueState<T>,valid:(value:T)=>boolean):ValueState<T>{return ((state.kind==="known"||state.kind==="partial")&&!valid(state.value))?{kind:"unavailable"}:state;}
export function CountValue({state,locale="en"}:{state:ValueState<number>;locale?:string}){return <Value state={validateState(state,n=>Number.isSafeInteger(n)&&n>=0)} format={n=>new Intl.NumberFormat(locale).format(n)}/>}

export type MoneyAmount={minor:number;currency:"INR"|"USD"|"EUR"|"GBP"};
function formatExactMoney(minor:number,currency:MoneyAmount["currency"],locale:string){
 const whole=BigInt(minor)/100n,cents=Number(BigInt(minor)%100n);
 const fraction=new Intl.NumberFormat(locale,{minimumIntegerDigits:2,useGrouping:false}).format(cents);
 return new Intl.NumberFormat(locale,{style:"currency",currency,currencyDisplay:"code",minimumFractionDigits:2,maximumFractionDigits:2}).formatToParts(whole).map(part=>part.type==="fraction"?fraction:part.value).join("");
}
/** Integer minor units; currency code remains explicit, no cross-currency aggregation. */
export function MoneyValue({state,locale="en"}:{state:ValueState<MoneyAmount>;locale?:string}){return <Value state={validateState(state,({minor,currency})=>Number.isSafeInteger(minor)&&minor>=0&&["INR","USD","EUR","GBP"].includes(currency))} format={({minor,currency})=>formatExactMoney(minor,currency,locale)}/>}
export type DateTimeAmount={instant:string;zone:string};
/** A named event zone and an exact offset-bearing instant are required. */
export function DateTimeValue({state,showUtc=false}:{state:ValueState<DateTimeAmount>;showUtc?:boolean}){return <Value state={validateState(state,({instant,zone})=>/T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(instant)&&Number.isFinite(Date.parse(instant))&&isEventZone(zone))} format={({instant,zone})=>{
 const iso=new Date(instant).toISOString(),label=eventTimeLabel(iso,zone);
 return <><time dateTime={iso}>{label} · {zone}</time>{showUtc&&<span className="carbon-value-context">UTC · {iso}</span>}</>;
 }}/> }
export type DurationAmount={milliseconds:number;sampleSize:number};
/** No inferred timing if there is no observed sample. */
export function DurationValue({state,locale="en"}:{state:ValueState<DurationAmount>;locale?:string}){return <Value state={validateState(state,({milliseconds,sampleSize})=>Number.isFinite(milliseconds)&&milliseconds>=0&&Number.isSafeInteger(sampleSize)&&sampleSize>0)} format={({milliseconds,sampleSize})=><>{milliseconds>0&&milliseconds<1?"<1 ms":milliseconds<1000?`${new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(milliseconds)} ms`:milliseconds<60000?`${new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(milliseconds/1000)} sec`:`${new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(milliseconds/60000)} min`}<span className="carbon-value-context">{new Intl.NumberFormat(locale).format(sampleSize)} observed {sampleSize===1?"sample":"samples"}</span></>}/>}
export function MetricInline<T>({label,state,format,scope,basis,className}:{label:string;state:ValueState<T>;format:(value:T)=>ReactNode;scope?:string;basis?:string;className?:string}){return <div className={cn("carbon-metric",className)}><div className="carbon-metric-label">{label}</div><Value state={state} format={format}/>{scope&&<small className="carbon-value-context">{scope}</small>}{basis&&<small className="carbon-value-context">{basis}</small>}</div>}
export type ProgressAmount={numerator:number;denominator:number};
/** Native progress is rendered only for a real, bounded denominator. */
export function ProgressValue({label,state}:{label:string;state:ValueState<ProgressAmount>}){return <div className="carbon-progress"><span>{label}</span><Value state={validateState(state,({numerator,denominator})=>Number.isSafeInteger(numerator)&&Number.isSafeInteger(denominator)&&denominator>0&&numerator>=0&&numerator<=denominator)} format={({numerator,denominator})=><><progress aria-label={label} max={denominator} value={numerator}/><span>{numerator} of {denominator}</span></>}/></div>}
