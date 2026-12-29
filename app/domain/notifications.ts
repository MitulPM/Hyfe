import {z} from "zod";
import {parseMode,type WorkspaceMode} from "./workspace-mode";
import {boundedPage} from "./discovery";
export function parseNotifications(p:URLSearchParams){return {filter:p.get("filter")==="unread"?"unread" as const:"all" as const,page:boundedPage(p.get("page")),workspace:parseMode(p.get("workspace"))};}
export function inboxHref(filter:"all"|"unread",page:number,workspace:WorkspaceMode|null){const p=new URLSearchParams();if(filter==="unread")p.set("filter",filter);if(page>1)p.set("page",String(page));if(workspace)p.set("workspace",workspace);return "/notifications"+(p.size?"?"+p:"");}
type Notice={type:string;resource_type:string;resource_id:string;update?:{id:string;event_id:string;title:string}|null;project?:{id:string;title:string}|null;event?:{id:string;title:string}|null};
export function notificationDestination(n:Notice,workspace?:WorkspaceMode|null){
 const id=z.string().uuid().safeParse(n.resource_id);
 if(n.update&&id.success&&n.update.id===id.data&&z.string().uuid().safeParse(n.update.event_id).success)return {label:n.update.title,href:`/app/events/${n.update.event_id}/updates?update=${id.data}`};
 if(n.project&&id.success&&n.project.id===id.data&&n.resource_type==="submission")return {label:"Project submitted: "+n.project.title,href:`/submissions/${id.data}`};
 if(n.event&&id.success&&n.event.id===id.data&&n.type==="event_cancelled")return {label:"Event cancelled: "+n.event.title,href:`/app/events/${id.data}`};
 if(n.type==="talent_evidence_requested"&&n.resource_type==="talent_evidence_review")return {label:"Project evidence awaiting review",href:id.success?`/organize/events/${id.data}/talent-evidence?view=pending`:null};
 if(n.type==="talent_evidence_decided"&&n.resource_type==="talent_evidence")return {label:"Project evidence review updated",href:id.success?`/app/talent-evidence?focus=${id.data}`:null};
 if(n.resource_type==="interview_request")return {label:n.type==="interview_requested"?"Interview proposal":"Interview request updated",href:id.success?(workspace==="recruiter"?"/recruit/pipeline":"/app/interviews")+"?focus="+id.data:null};
 if(n.resource_type==="sponsorship_interest")return {label:"Sponsorship interest updated",href:id.success?(workspace==="sponsor"?`/sponsor/interests/${id.data}`:workspace==="organizer"?`/organize/sponsorship/${id.data}`:null):null};
 if(n.resource_type==="judge_assignment")return {label:"Judging invitation",href:id.success?`/app/events/${id.data}/judging`:null};
 if(n.resource_type==="team_invite"){
  const label=n.type==="invite_accepted"?"Team invitation accepted":n.type==="invite_declined"?"Team invitation declined":"Team invitation";
  return {label,href:id.success?`/invites?invite=${id.data}`:null};
 }
 if(n.type==="event_cancelled")return {label:"Event cancelled",href:null};
 if(n.type==="submission_submitted")return {label:"Project submitted",href:null};
 if(n.type==="team_invitation"||n.type==="invite_received")return {label:"Team invitation",href:null};
 if(n.type==="event_update"||n.type==="announcement")return {label:"Event update",href:null};
 return {label:"Workspace update",href:null};
}
