import {Link} from "react-router";
import {ArrowRight} from "lucide-react";
import {useId,type ReactNode} from "react";
import type {FocusAction} from "../../domain/workspace-focus";
import "./task-workspace.css";
/** A focal task, not a billboard. The caller derives the action from verified state. */
export function TaskFocus({title,context,children,action,secondary,kind="task"}:{title:string;context?:ReactNode;children?:ReactNode;action?:FocusAction;secondary?:ReactNode;kind?:"task"|"quiet"}){
 const id=useId();return <section className="task-focus" aria-labelledby={id} data-signal={action&&kind==="task"?"primary":undefined}><div className="task-focus-body">{context&&<div className="task-focus-meta">{context}</div>}<h2 id={id}>{title}</h2>{children&&<div className="task-focus-detail">{children}</div>}</div>{(action||secondary)&&<div className="task-focus-actions">{action&&<Link className={kind==="task"?"ButtonTrigger":"workspace-secondary"} to={action.to}>{action.label}<ArrowRight size={16} aria-hidden="true"/></Link>}{secondary}</div>}</section>
}
export function TaskList({title,items,empty,action}:{title:string;items:{id:string;title:string;detail?:ReactNode;meta?:ReactNode;to:string}[];empty?:ReactNode;action?:ReactNode}){
 const id=useId();return <section className="task-list" aria-labelledby={id}><header><h2 id={id}>{title}</h2>{action}</header>{items.length?<ul>{items.map(item=><li key={item.id}><Link to={item.to}><div><strong>{item.title}</strong>{item.detail&&<span>{item.detail}</span>}</div>{item.meta&&<div className="task-list-meta">{item.meta}</div>}<ArrowRight size={16} aria-hidden="true"/></Link></li>)}</ul>:<div className="task-list-empty">{empty}</div>}</section>
}
export function WorkStages({label,items}:{label:string;items:{label:string;value:number|null;to:string;detail?:string;current?:boolean}[]}){return <nav className="work-stages" aria-label={label}>{items.map(item=><Link key={item.label} to={item.to} aria-current={item.current?"page":undefined}><strong>{item.value??"—"}</strong><span>{item.label}</span>{item.detail&&<small>{item.detail}</small>}</Link>)}</nav>}
