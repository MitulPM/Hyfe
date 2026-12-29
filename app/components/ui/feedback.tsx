import type {ReactNode} from "react";
import {CheckCircle2,TriangleAlert,Info,CircleAlert,Circle} from "lucide-react";
import {cn} from "../../lib/utils";
import "./carbon-primitives.css";

export type StatusKind="neutral"|"success"|"warning"|"danger"|"info";
const icons={neutral:Circle,success:CheckCircle2,warning:TriangleAlert,danger:CircleAlert,info:Info};
/** Human-readable status, not an authorization decision or arbitrary color. */
export function Status({kind="neutral",label,announce=false,className}:{kind?:StatusKind;label:string;announce?:boolean;className?:string}){const Icon=icons[kind];return <span className={cn("carbon-status",className)} data-kind={kind} role={announce?"status":undefined}>{kind!=="neutral"&&<Icon size={15} aria-hidden="true"/>}<span>{label}</span></span>}
/** Construct only from a confirmed server response or verified loader receipt. */
export type ConfirmedReceipt={state:"confirmed";result:string;target:string;version?:string|number;detail?:string};
export function Receipt({receipt,nextAction,className}:{receipt:ConfirmedReceipt|null;nextAction?:ReactNode;className?:string}){
 if(!receipt||receipt.state!=="confirmed")return null;
 return <div className={cn("carbon-feedback",className)} data-kind="success"><div className="carbon-feedback-body" role="status"><CheckCircle2 size={20} aria-hidden="true"/><div><strong>{receipt.result}</strong><p>{receipt.target}{receipt.version!==undefined?` · Version ${receipt.version}`:""}</p>{receipt.detail&&<p>{receipt.detail}</p>}</div></div>{nextAction&&<div className="carbon-feedback-action">{nextAction}</div>}</div>;
}
export function InlineError({title,description,action,announce=true,className}:{title:string;description?:ReactNode;action?:ReactNode;announce?:boolean;className?:string}){
 return <div className={cn("carbon-feedback",className)} data-kind="danger"><div className="carbon-feedback-body" role={announce?"alert":undefined}><CircleAlert size={20} aria-hidden="true"/><div><strong>{title}</strong>{description&&<p>{description}</p>}</div></div>{action&&<div className="carbon-feedback-action">{action}</div>}</div>;
}
export type EmptyKind="new"|"filtered"|"exhausted"|"no-permitted-work"|"gate-closed"|"schema-unavailable";
/** Explicit empty reason; not a substitute for failed/unknown data. */
export function EmptyState({kind,title,description,action,className}:{kind:EmptyKind;title:string;description:ReactNode;action?:ReactNode;className?:string}){
 return <div className={cn("carbon-empty",className)} data-kind={kind}><strong>{title}</strong><p>{description}</p>{action&&<div className="carbon-empty-action">{action}</div>}</div>;
}
/** Actual pending state supplied by the active action/loader; not a timer. */
export function PendingRegion({pending,label,children,className}:{pending:boolean;label:string;children:ReactNode;className?:string}){return <div className={cn("carbon-pending-region",className)}><div role="status" className="carbon-pending-status">{pending?<><span aria-hidden="true" className="carbon-pending-dot"/>{label}</>:null}</div><div aria-busy={pending}>{children}</div></div>}
export function Skeleton({className,shape="line"}:{className?:string;shape?:"line"|"block"|"circle"}){return <span aria-hidden="true" className={cn("carbon-skeleton",className)} data-shape={shape}/>}
