import {useId,type HTMLAttributes,type ReactNode} from "react";
import {Link,type To} from "react-router";
import {ArrowLeft} from "lucide-react";
import "./patterns.css";

type Gap="xs"|"sm"|"md"|"lg"|"xl";
type FlowProps=HTMLAttributes<HTMLDivElement>&{gap?:Gap};
const join=(...values:(string|undefined|false)[])=>values.filter(Boolean).join(" ");

export function Stack({gap="md",className,...props}:FlowProps){
 return <div {...props} className={join("hyfe-pattern-stack",className)} data-gap={gap}/>;
}
export function Cluster({gap="sm",className,...props}:FlowProps){
 return <div {...props} className={join("hyfe-pattern-cluster",className)} data-gap={gap}/>;
}
export function Grid({gap="md",columns="equal",className,...props}:FlowProps&{columns?:"equal"|"attention"|"form"}){
 return <div {...props} className={join("hyfe-pattern-grid",className)} data-gap={gap} data-columns={columns}/>;
}
/** The actual main landmark belongs to the shell. This container never creates a nested main. */
export function PageContainer({measure="wide",className,...props}:HTMLAttributes<HTMLDivElement>&{measure?:"wide"|"form"|"reading"}){
 return <div {...props} className={join("hyfe-pattern-page",className)} data-measure={measure}/>;
}
export function PageHeader({title,id,context,description,actions,className}:{title:ReactNode;id?:string;context?:ReactNode;description?:ReactNode;actions?:ReactNode;className?:string}){
 return <header className={join("hyfe-pattern-header",className)}><div className="hyfe-pattern-heading">
 {context&&<div className="hyfe-pattern-context">{context}</div>}
 <h1 id={id} tabIndex={id?-1:undefined}>{title}</h1>
 {description&&<p className="hyfe-pattern-description">{description}</p>}
 </div>{actions&&<div className="hyfe-pattern-header-actions">{actions}</div>}</header>;
}
export function Section({title,description,actions,children,id,className}:{title:ReactNode;description?:ReactNode;actions?:ReactNode;children:ReactNode;id?:string;className?:string}){
 const generated=useId(),headingId=id??generated;
 return <section className={join("hyfe-pattern-section",className)} aria-labelledby={headingId}><header className="hyfe-pattern-section-head"><div><h2 id={headingId}>{title}</h2>{description&&<p className="hyfe-pattern-description">{description}</p>}</div>{actions&&<div className="hyfe-pattern-section-actions">{actions}</div>}</header>{children}</section>;
}
/** Selection is provided by the addressable route; this primitive never owns selection or navigation. 
 * Desktop queue and inspector remain in one document scroll by default. On narrow viewports
 * only the selected detail or the queue is displayed; no modal or cloned controls. */
export function SplitPane({queue,detail,detailActive=false,queueLabel="Records",className}:{queue:ReactNode;detail?:ReactNode;detailActive?:boolean;queueLabel?:string;className?:string}){
 const hasDetail=Boolean(detail)&&detailActive;
 return <div className={join("hyfe-pattern-split",className)} data-detail-active={hasDetail?"true":"false"}>
 <section className="hyfe-pattern-split-queue" aria-label={queueLabel}>{queue}</section>
 {hasDetail&&<div className="hyfe-pattern-split-detail">{detail}</div>}
 </div>;
}
export function DetailInspector({title,backTo,backLabel="Back to results",children,actions,className}:{title:ReactNode;backTo:To;backLabel?:string;children:ReactNode;actions?:ReactNode;className?:string}){
 const id=useId();
 return <section className={join("hyfe-pattern-inspector",className)} aria-labelledby={id}>
 <Link to={backTo} className="hyfe-pattern-back"><ArrowLeft size={16} aria-hidden="true"/>{backLabel}</Link>
 <header className="hyfe-pattern-section-head"><h2 id={id}>{title}</h2>{actions&&<div className="hyfe-pattern-section-actions">{actions}</div>}</header>
 {children}
 </section>;
}
/** Inline by default and on mobile. Sticky is opt-in for desktop only. */
export function StickyActionBar({children,sticky=false,className,label}:{children:ReactNode;sticky?:boolean;className?:string;label?:string}){
 return <div className={join("hyfe-pattern-actionbar",className)} data-sticky={sticky?"true":"false"} role={label?"group":undefined} aria-label={label}>{children}</div>;
}
