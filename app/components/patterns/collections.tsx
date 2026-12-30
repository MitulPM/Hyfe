import {useEffect,useId,useState,type ReactNode} from "react";
import {Form,Link,type To} from "react-router";
import {Search,X,ArrowLeft,ArrowRight,ArrowUpDown,ArrowUp,ArrowDown} from "lucide-react";
import "./patterns.css";

type QueryPatch=Readonly<Record<string,string|null|undefined>>;
/** Caller supplies validated route query state. This helper only edits URL fields;
 * null removes, undefined retains. No route/role/filter validation or authority. */
export function collectionHref(path:string,current:URLSearchParams,patch:QueryPatch,resetKeys:readonly string[]=["page","cursor","focus"]){
 if(!/^\/(?!\/)[^?#\\]*$/.test(path)||/[\u0000-\u0020]/.test(path))throw new Error("Expected an internal route path.");
 const params=new URLSearchParams(current);
 const changing=Object.entries(patch).some(([name,value])=>value!==undefined&&params.get(name)!==value);
 if(changing)for(const name of resetKeys)params.delete(name);
 for(const [name,value] of Object.entries(patch)){if(value===null)params.delete(name);else if(value!==undefined)params.set(name,value);}
 return path+(params.size?"?"+params.toString():"");
}

type SearchField={name?:string;label:string;value:string;placeholder?:string;maxLength?:number};
/** One GET form. A responsive disclosure can wrap caller-supplied filters inside it,
 * not duplicate the fields. Actual applied query remains server/route authority. */
export function CollectionToolbar({action,search,hidden,filters,children,clearTo,pending=false,submitLabel="Apply filters",clearLabel="Clear all",label="Collection filters"}:{
 action?:string;search?:SearchField;hidden?:Readonly<Record<string,string>>;filters?:ReactNode;children?:ReactNode;clearTo?:To;pending?:boolean;submitLabel?:string;clearLabel?:string;label?:string
}){
 const id=useId(),applied=search?.value??"",[draft,setDraft]=useState(applied);
 useEffect(()=>setDraft(applied),[applied]);
 return <Form method="get" action={action} className="hyfe-pattern-toolbar" aria-label={label} aria-busy={pending||undefined}>
 {Object.entries(hidden??{}).map(([name,value])=><input key={name} type="hidden" name={name} value={value}/>)}
 {search&&<div className="hyfe-pattern-search"><label htmlFor={id}>{search.label}</label><div className="hyfe-pattern-search-control"><Search size={16} aria-hidden="true"/><input id={id} type="search" name={search.name??"q"} placeholder={search.placeholder} maxLength={search.maxLength??100} value={draft} onChange={e=>setDraft(e.target.value)}/></div></div>}
 {filters&&<div className="hyfe-pattern-filters">{filters}</div>}
 {children}
 <div className="hyfe-pattern-toolbar-actions"><button type="submit" className="ButtonTrigger hyfe-pattern-toolbar-submit" disabled={pending}>{pending?"Updating…":submitLabel}</button>{clearTo!==undefined&&<Link to={clearTo} className="hyfe-pattern-textlink">{clearLabel}</Link>}</div>
 </Form>;
}
export type AppliedFilter={id:string;label:string;removeTo:To};
export function AppliedFilters({filters,label="Applied filters"}:{filters:readonly AppliedFilter[];label?:string}){
 if(!filters.length)return null;
 return <ul className="hyfe-pattern-applied" aria-label={label}>{filters.map(filter=><li key={filter.id}><Link to={filter.removeTo} aria-label={"Remove filter "+filter.label}>{filter.label}<X size={14} aria-hidden="true"/></Link></li>)}</ul>;
}
/** Supplied result label may state a known total or bounded window; never manufactures counts. */
export function CollectionStatus({children,pending=false}:{children:ReactNode;pending?:boolean}){
 return <p className="hyfe-pattern-collection-status" role="status" aria-live="polite">{pending?"Updating results…":children}</p>;
}
export function RecordLink({to,children,current=false,className}:{to:To;children:ReactNode;current?:boolean;className?:string}){
 return <Link to={to} aria-current={current?"page":undefined} className={["hyfe-pattern-record-link",className].filter(Boolean).join(" ")}>{children}</Link>;
}
export function RecordList<T>({items,getKey,renderItem,empty,label,pending=false,density="comfortable"}:{
 items:readonly T[];getKey:(item:T)=>string;renderItem:(item:T)=>ReactNode;empty?:ReactNode;label:string;pending?:boolean;density?:"comfortable"|"compact"
}){
 return <div aria-busy={pending||undefined}>{items.length===0?empty:<ul className="hyfe-pattern-record-list" aria-label={label} data-density={density}>{items.map(item=><li key={getKey(item)}>{renderItem(item)}</li>)}</ul>}</div>;
}
export type DataColumn<T>={id:string;label:ReactNode;cell:(item:T)=>ReactNode;rowHeader?:boolean;sort?:{to:To;direction?:"ascending"|"descending"};align?:"start"|"end"};
/** Real native table with explicitly scoped horizontal overflow. A route may
 * choose RecordList instead when mobile comparison needs are simple. Neither
 * component sorts, paginates or grants actions over an incomplete dataset. */
export function DataTable<T>({columns,rows,getKey,caption,empty,pending=false,density="compact"}:{
 columns:readonly DataColumn<T>[];rows:readonly T[];getKey:(item:T)=>string;caption:string;empty?:ReactNode;pending?:boolean;density?:"comfortable"|"compact"
}){
 if(columns.length===0)return <div aria-busy={pending||undefined}>{empty}</div>;
 return <div className="hyfe-pattern-table-wrap" aria-busy={pending||undefined}>
 <p className="hyfe-pattern-table-cue">Scroll across the table when needed.</p>
 <div className="hyfe-pattern-table-scroll" role="region" aria-label={caption+" — scrollable table"} tabIndex={0}>
 <table data-density={density} className="hyfe-pattern-table"><caption>{caption}</caption>
 <thead><tr>{columns.map(col=><th key={col.id} scope="col" data-align={col.align??"start"} aria-sort={col.sort?.direction}>{col.sort?<Link to={col.sort.to} className="hyfe-pattern-sort">{col.label}{col.sort.direction==="ascending"?<ArrowUp size={14} aria-hidden="true"/>:col.sort.direction==="descending"?<ArrowDown size={14} aria-hidden="true"/>:<ArrowUpDown size={14} aria-hidden="true"/>}</Link>:col.label}</th>)}</tr></thead>
 <tbody>{rows.length?rows.map(row=><tr key={getKey(row)}>{columns.map(col=>col.rowHeader?<th key={col.id} scope="row" data-align={col.align??"start"}>{col.cell(row)}</th>:<td key={col.id} data-align={col.align??"start"}>{col.cell(row)}</td>)}</tr>):<tr><td colSpan={columns.length}>{empty}</td></tr>}</tbody>
 </table></div></div>;
}
export function Pager({previous,next,current,label="Pages"}:{previous?:To|null;next?:To|null;current:ReactNode;label?:string}){
 if(previous==null&&next==null)return null;
 return <nav className="hyfe-pattern-pager" aria-label={label}>
 {previous!=null?<Link to={previous} className="hyfe-pattern-pager-link"><ArrowLeft size={16} aria-hidden="true"/>Previous</Link>:<span/>}
 <span aria-current="page">{current}</span>
 {next!=null?<Link to={next} className="hyfe-pattern-pager-link">Next<ArrowRight size={16} aria-hidden="true"/></Link>:<span/>}
 </nav>;
}
