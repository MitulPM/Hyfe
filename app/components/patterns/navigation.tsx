import {useEffect,useRef,type ReactNode} from "react";
import {Link,type To} from "react-router";
import {ChevronRight} from "lucide-react";
import "./patterns.css";

export type BreadcrumbItem={id:string;label:ReactNode;to?:To};
/** All labels and routes come from the currently authorized loader/navigation registry. */
export function Breadcrumbs({items,label="Breadcrumb"}:{items:readonly BreadcrumbItem[];label?:string}){
 if(!items.length)return null;
 return <nav aria-label={label} className="hyfe-pattern-breadcrumb"><ol>{items.map((item,index)=><li key={item.id}>
 {index>0&&<ChevronRight size={14} aria-hidden="true"/>}
 {index===items.length-1?<span aria-current="page">{item.label}</span>:item.to!==undefined?<Link to={item.to}>{item.label}</Link>:<span>{item.label}</span>}
 </li>)}</ol></nav>;
}
export type ContextNavItem={id:string;label:ReactNode;to:To};
/** Native route links: no tab roles, inferred authority or intercepted click handlers. */
export function ContextNav({items,active,label}:{items:readonly ContextNavItem[];active:string;label:string}){
 const nav=useRef<HTMLElement>(null);
 useEffect(()=>{
  const container=nav.current,selected=container?.querySelector<HTMLElement>('[aria-current="page"]');
  if(!container||!selected)return;
  const target=selected.getBoundingClientRect(),bounds=container.getBoundingClientRect();
  // Reveal the active link without stealing focus or moving the document scroll.
  if(target.left<bounds.left)container.scrollLeft-=bounds.left-target.left;
  else if(target.right>bounds.right)container.scrollLeft+=target.right-bounds.right;
 },[active]);
 if(!items.length)return null;
 return <nav ref={nav} className="hyfe-pattern-context-nav" aria-label={label}>
 <ul>{items.map(item=><li key={item.id}><Link to={item.to} aria-current={item.id===active?"page":undefined}>{item.label}</Link></li>)}</ul>
 </nav>;
}
