import {Form,Link,useNavigation} from "react-router";
import {useState,useEffect} from "react";
import {ArrowLeft,ArrowRight,Search} from "lucide-react";
import {type ScopedFilters,scopedListHref} from "../domain/event-operations";
type Path="/teams"|"/submissions";
export function ScopedListFilters({path,event,filters,statuses,queryLabel}:{path:Path;event:string;filters:ScopedFilters;statuses:{value:string;label:string}[];queryLabel:string}){
 const [q,setQ]=useState(filters.q),[status,setStatus]=useState(filters.status);
 useEffect(()=>{setQ(filters.q);setStatus(filters.status)},[filters.q,filters.status]);
 const busy=useNavigation().state!=="idle";
 return <Form method="get" className="roster-query"><input type="hidden" name="event" value={event}/><input type="hidden" name="workspace" value="organizer"/>
 <div><label htmlFor="scoped-query">{queryLabel}</label><div className="discovery-input"><Search size={16}/><input id="scoped-query" name="q" maxLength={100} value={q} onChange={e=>setQ(e.target.value)}/></div></div>
 <div><label htmlFor="scoped-status">Status</label><select id="scoped-status" name="status" value={status} onChange={e=>setStatus(e.target.value)}>{statuses.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
 <button className="workspace-secondary" disabled={busy}>Apply filters</button>{(filters.q||filters.status!=="all")&&<Link className="workspace-back" to={scopedListHref(path,event,{q:"",status:"all",page:1})}>Clear filters</Link>}
 </Form>
}
export function ScopedListPager({path,event,filters,hasNext}:{path:Path;event:string;filters:ScopedFilters;hasNext:boolean}){
 if(filters.page===1&&!hasNext)return null;
 return <nav className="workspace-pager" aria-label="Event records pages">{filters.page>1?<Link className="workspace-secondary" to={scopedListHref(path,event,filters,filters.page-1)}><ArrowLeft size={16}/> Previous</Link>:<span/>}<span>Page {filters.page}</span>{hasNext&&filters.page<500?<Link className="workspace-secondary" to={scopedListHref(path,event,filters,filters.page+1)}>Next <ArrowRight size={16}/></Link>:<span/>}</nav>
}
