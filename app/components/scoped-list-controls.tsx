import {Link,useNavigation} from "react-router";
import {ArrowLeft,ArrowRight} from "lucide-react";
import {type ScopedFilters,scopedListHref} from "../domain/event-operations";
import {CollectionToolbar,AppliedFilters} from "./patterns";
import {Field} from "./ui/field";
import {Select} from "./ui/input";
type Path="/teams"|"/submissions";
export function ScopedListFilters({path,event,filters,statuses,queryLabel}:{path:Path;event:string;filters:ScopedFilters;statuses:{value:string;label:string}[];queryLabel:string}){
 const busy=useNavigation().state!=="idle";
 const filterItems=[...(filters.q?[{id:"q",label:filters.q,removeTo:scopedListHref(path,event,{...filters,q:"",page:1})}]:[]),...(filters.status!=="all"?[{id:"status",label:statuses.find(s=>s.value===filters.status)?.label??filters.status,removeTo:scopedListHref(path,event,{...filters,status:"all",page:1})}]:[])];
 return <><CollectionToolbar key={JSON.stringify([event,filters.q,filters.status])} action={path} search={{name:"q",label:queryLabel,value:filters.q,maxLength:100}} hidden={{event,workspace:"organizer"}} filters={<Field label="Status" id="scoped-status"><Select name="status" defaultValue={filters.status}>{statuses.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</Select></Field>} clearTo={filterItems.length?scopedListHref(path,event,{q:"",status:"all",page:1}):undefined} pending={busy} clearLabel="Clear filters"/><AppliedFilters filters={filterItems}/></>;
}
export function ScopedListPager({path,event,filters,hasNext}:{path:Path;event:string;filters:ScopedFilters;hasNext:boolean}){
 if(filters.page===1&&!hasNext)return null;
 return <nav className="workspace-pager" aria-label="Event records pages">{filters.page>1?<Link className="workspace-secondary" to={scopedListHref(path,event,filters,filters.page-1)}><ArrowLeft size={16}/> Previous</Link>:<span/>}<span>Page {filters.page}</span>{hasNext&&filters.page<500?<Link className="workspace-secondary" to={scopedListHref(path,event,filters,filters.page+1)}>Next <ArrowRight size={16}/></Link>:<span/>}</nav>
}
