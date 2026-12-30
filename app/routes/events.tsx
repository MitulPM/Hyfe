import "../styles-carbon-event.css";
import {useEffect,useState} from "react";
import {Form,Link,useLoaderData,useNavigation} from "react-router";
import {ArrowLeft,ArrowUpRight,CalendarDays,MapPin,UsersRound,Compass,Search,CalendarPlus,ArrowRight} from "lucide-react";
import {listPublishedEvents} from "../server/queries";
import {discoveryHref,parseDiscovery,registrationWindow,discoveryPageSize} from "../domain/discovery";
import {eventTimeLabel} from "../domain/event-time";
import {useWorkspacePresentation} from "../components/workspace-presentation";
import {PageContainer,PageHeader,Section,AppliedFilters,Pager,DateTime} from "../components/patterns";
import {Field} from "../components/ui/field";
import {Input,Select} from "../components/ui/input";
import {InlineError,EmptyState,Status} from "../components/ui/feedback";
import {modeHref} from "../domain/workspace-mode";
export const links=()=>[{rel:"preload",as:"image",href:"/hyfe-discovery.svg",fetchPriority:"high" as const}];
export const meta=()=>[{title:"Discover hackathons | Hyfe"},{name:"description",content:"Browse published hackathons by location, format and registration window."}];
export async function loader({request}:{request:Request}){
 const url=new URL(request.url),filters=parseDiscovery(url.searchParams);
 // Resolve the query once before the route commits. Keeping nested deferred
 // route trees alive during navigation caused duplicated forms and stale pages.
 const results=await listPublishedEvents(request,{q:filters.q||undefined,city:filters.city||undefined,mode:filters.mode||undefined,window:filters.window,page:filters.page,limit:discoveryPageSize});
 return {results,filters,now:Date.now()};
}
export default function Events(){
 const privateView=useWorkspacePresentation();const {results,filters,now}=useLoaderData<typeof loader>(),{q,city,mode,window,page,workspace}=filters,{events,error,hasNext}=results;
 // One long-lived form: changing a route query must not mount a second form.
 // Sync applied URL values for back/forward and clear, while preserving typed drafts.
 const [draft,setDraft]=useState({q,city,mode,window});
 useEffect(()=>setDraft({q,city,mode,window}),[q,city,mode,window]);
 const filtered=!!(q||city||mode||window),navigation=useNavigation(),searching=navigation.state!=="idle"&&navigation.location?.pathname==="/events";
 const reset=discoveryHref({q:"",city:"",mode:"",window:"",page:1,workspace});
 const applied=([ ["q",q],["city",city],["mode",mode],["window",window] ] as const).flatMap(([key,value])=>value?[{id:key,label:key==="mode"?({online:"Online",in_person:"In person",hybrid:"Hybrid"}[value]??value):key==="window"?({open:"Registration open",upcoming:"Upcoming",past:"Past events"}[value]??value):value,removeTo:discoveryHref({...filters,[key]:"",page:1})}]:[]);
 if(privateView)return <PageContainer className="carbon-event-page task-discovery">
 <PageHeader title="Discover hackathons." description="Find an event that fits your schedule, interests and format."/>
 <Form method="get" className="hyfe-pattern-toolbar discovery-search-filters" aria-label="Search and filter events">{workspace&&<input type="hidden" name="workspace" value={workspace}/>}
 <div className="carbon-event-filter"><Field label="Search events" id="title-filter"><Input type="search" name="q" placeholder="Hackathon name" value={draft.q} onChange={e=>setDraft(d=>({...d,q:e.target.value}))} maxLength={100}/></Field><Field label="Location" id="city-filter"><Input name="city" placeholder="Any city" value={draft.city} onChange={e=>setDraft(d=>({...d,city:e.target.value}))} maxLength={100}/></Field>
 <Field label="Format" id="mode-filter"><Select name="mode" value={draft.mode} onChange={e=>setDraft(d=>({...d,mode:e.target.value as typeof mode}))}><option value="">All formats</option><option value="online">Online</option><option value="in_person">In person</option><option value="hybrid">Hybrid</option></Select></Field>
 <Field label="When" id="window-filter"><Select name="window" value={draft.window} onChange={e=>setDraft(d=>({...d,window:e.target.value as typeof window}))}><option value="">All dates</option><option value="open">Registration open</option><option value="upcoming">Upcoming</option><option value="past">Past events</option></Select></Field></div>
 <div className="carbon-event-actions"><button className="ButtonTrigger" type="submit" disabled={searching}>{searching?"Finding events…":"Find events"}</button>{filtered&&<Link to={reset}>Clear filters</Link>}</div></Form>
 <AppliedFilters filters={applied}/>
 <div className="mt-6" aria-busy={searching}>{searching&&<p role="status" className="carbon-event-meta">Updating results…</p>}<Section title={filtered?"Search results":"Published hackathons"} actions={<span className="carbon-event-meta">{error?"Unavailable":events.length?("Showing "+((page-1)*discoveryPageSize+1)+"–"+((page-1)*discoveryPageSize+events.length)+(hasNext?" · more available":"")):"0 events"}</span>}>
 {error?<InlineError title="Events couldn’t load" action={<Link reloadDocument to={discoveryHref(filters)}>Retry</Link>}/>:!events.length?<EmptyState kind={page>1?"exhausted":filtered?"filtered":"new"} title={page>1?"No more events":filtered?"No matching hackathons":"No hackathons published yet"} description={page>1?"Return to the previous results.":filtered?"Try a different search, city or format.":"New published events will appear here."} action={page>1?<Link to={discoveryHref(filters,page-1)}>Previous page</Link>:filtered?<Link to={reset}>Clear filters</Link>:undefined}/>:<ul className="hyfe-discovery-records" aria-label="Published events">{events.map(e=><li key={e.id}><Link to={workspace?modeHref("/events/"+e.slug,workspace):"/events/"+e.slug} prefetch="intent"><div className="discovery-record-date"><CalendarDays size={20} aria-hidden="true"/><DateTime value={e.starts_at} zone={e.timezone} withTime={false}/></div><div className="discovery-record-body"><h3>{e.title}</h3>{e.summary&&<p>{e.summary}</p>}<div><span><MapPin size={15} aria-hidden="true"/>{e.city||"Location not set"} · {e.mode.replaceAll("_"," ")}</span><span><UsersRound size={15} aria-hidden="true"/>{e.capacity?`${e.capacity} total places`:"Capacity not specified"}</span></div></div><div className="discovery-record-end"><Status label={registrationWindow(e,now)} kind={registrationWindow(e,now)==="Registration open"?"info":"neutral"}/><ArrowRight size={19} aria-hidden="true"/></div></Link></li>)}</ul>}
 <Pager label="Event pages" previous={page>1?discoveryHref(filters,page-1):null} next={hasNext&&page<500?discoveryHref(filters,page+1):null} current={`Page ${page}`}/>
 </Section></div></PageContainer>;
 return <section className="discovery">
 <div className="discovery-header"><div><p className="discovery-label"><Compass size={18}/> Hackathon discovery</p><h1>Discover <span>hackathons.</span></h1><p>Find the right event for your next build.</p></div><div className="discovery-header-art" aria-hidden="true"/></div>
 <Form method="get" className="discovery-filters discovery-search-filters">{workspace&&<input type="hidden" name="workspace" value={workspace}/>}
 <div className="discovery-title-search"><label htmlFor="title-filter">Search events</label><div className="discovery-input"><Search size={17}/><input id="title-filter" name="q" placeholder="Hackathon name" value={draft.q} onChange={e=>setDraft(d=>({...d,q:e.target.value}))} maxLength={100}/></div></div>
 <div className="discovery-location-search"><label htmlFor="city-filter">Location</label><div className="discovery-input"><MapPin size={17}/><input id="city-filter" name="city" placeholder="Any city" value={draft.city} onChange={e=>setDraft(d=>({...d,city:e.target.value}))} maxLength={100}/></div></div>
 <div><label htmlFor="mode-filter">Format</label><select id="mode-filter" name="mode" value={draft.mode} onChange={e=>setDraft(d=>({...d,mode:e.target.value as typeof mode}))}><option value="">All formats</option><option value="online">Online</option><option value="in_person">In person</option><option value="hybrid">Hybrid</option></select></div>
 <div><label htmlFor="window-filter">When</label><select id="window-filter" name="window" value={draft.window} onChange={e=>setDraft(d=>({...d,window:e.target.value as typeof window}))}><option value="">All dates</option><option value="open">Registration open</option><option value="upcoming">Upcoming</option><option value="past">Past events</option></select></div>
 <button className="ButtonTrigger gap-2" type="submit" disabled={searching}><Search size={16}/> {searching?"Finding events…":"Find events"}</button>
 {filtered&&<Link to={reset} className="discovery-reset">Clear filters</Link>}
 </Form>
 <div className="discovery-results" aria-busy={searching}>{searching&&<span className="sr-only" role="status">Loading events…</span>}
 <header><h2>{filtered?"Search results":"Published hackathons"}</h2><span>{error?"Unavailable":events.length?("Showing "+((page-1)*discoveryPageSize+1)+"–"+((page-1)*discoveryPageSize+events.length)+(hasNext?" · more available":"")):"0 events"}</span></header>
 {error?<DiscoveryUnavailable href={discoveryHref(filters)}/>:!events.length?<div className="discovery-empty"><div className="discovery-empty-icon"><CalendarPlus size={35} strokeWidth={1.4}/></div><h3>{page>1?"No more events":filtered?"No matching hackathons":"The next hackathon starts here."}</h3><p>{page>1?"Return to the previous results.":filtered?"Try a different search, city or format.":"No hackathons have been published yet."}</p><Link to={page>1?discoveryHref(filters,page-1):filtered?reset:"/organize"} className="ButtonTrigger">{page>1?"Previous page":filtered?"Clear filters":"Organize an event"}<ArrowUpRight size={16}/></Link></div>:<>
 <div className="event-discovery-grid">{events.map(e=><Link prefetch="intent" key={e.id} to={workspace?modeHref("/events/"+e.slug,workspace):"/events/"+e.slug} className="event-discovery-card"><div className="event-card-top"><span className="event-format">{e.mode.replaceAll("_"," ")}</span><ArrowUpRight size={21}/></div><h3>{e.title}</h3><p>{e.summary||"Explore event details and registration."}</p><div className="event-card-meta"><span><CalendarDays size={16}/>{eventTimeLabel(e.starts_at,e.timezone,false)??"Date TBA"}</span><span><MapPin size={16}/>{e.city||"Location TBA"}</span><span><UsersRound size={16}/>{e.capacity?`${e.capacity} total places`:"Capacity not specified"}</span></div><span className="event-card-link">{registrationWindow(e,now)} <ArrowUpRight size={15}/></span></Link>)}</div>
 {(page>1||hasNext)&&<nav className="workspace-pager" aria-label="Event pages">{page>1?<Link className="workspace-secondary" to={discoveryHref(filters,page-1)}><ArrowLeft size={16}/> Previous</Link>:<span/>}<span>Page {page}</span>{hasNext&&page<500?<Link className="workspace-secondary" to={discoveryHref(filters,page+1)}>Next <ArrowRight size={16}/></Link>:<span/>}</nav>}
 </>}
 </div>
 </section>
}
function DiscoveryUnavailable({href}:{href:string}){return <div className="discovery-empty" role="alert"><Compass size={35}/><h3>Events couldn’t load</h3><p>Try again in a moment.</p><Link className="ButtonTrigger" reloadDocument to={href}>Retry</Link></div>}
