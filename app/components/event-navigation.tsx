import {Link} from "react-router";
import {ArrowLeft} from "lucide-react";
export type EventSection="overview"|"people"|"teams"|"projects"|"updates"|"judging"|"outcomes";
export function EventNavigation({eventId,owner,judging,active}:{eventId:string;owner:boolean;judging?:boolean;active:EventSection}){
 const base=(owner?"/organize/events/":"/app/events/")+eventId;
 const suffix="?event="+eventId+(owner?"&workspace=organizer":"");
 const links:{id:EventSection;label:string;href:string}[]=[{id:"overview",label:"Overview",href:base}];
 if(owner)links.push({id:"people",label:"People",href:base+"/people"});
 links.push({id:"teams",label:owner?"Teams":"My teams",href:"/teams"+suffix},{id:"projects",label:"Projects",href:"/submissions"+suffix},{id:"updates",label:"Updates",href:base+"/updates"});
 if(owner&&judging)links.push({id:"judging",label:"Judging",href:base+"/judging"});
 links.push({id:"outcomes",label:"Outcomes",href:base+"/outcomes"});
 return <div className="event-nav-wrap"><Link className="workspace-back" to={owner?"/organize/events":"/app/events"}><ArrowLeft size={16}/>{owner?"Organized events":"My events"}</Link><nav aria-label="Event navigation" className="event-section-nav">{links.map(l=><Link key={l.id} aria-current={active===l.id?"page":undefined} to={l.href} prefetch="intent">{l.label}</Link>)}</nav></div>;
}
