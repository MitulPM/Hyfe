import {parseMode,type WorkspaceMode} from "./workspace-mode";
import {boundedPage} from "./discovery";
export function parseNotifications(p:URLSearchParams){return {filter:p.get("filter")==="unread"?"unread" as const:"all" as const,page:boundedPage(p.get("page")),workspace:parseMode(p.get("workspace"))};}
export function inboxHref(filter:"all"|"unread",page:number,workspace:WorkspaceMode|null){const p=new URLSearchParams();if(filter==="unread")p.set("filter",filter);if(page>1)p.set("page",String(page));if(workspace)p.set("workspace",workspace);return "/notifications"+(p.size?"?"+p:"");}
type Notice={type:string;resource_type:string;resource_id:string;update?:{id:string;event_id:string;title:string}|null};
export function notificationDestination(n:Notice){
 if(n.update)return {label:n.update.title,href:`/app/events/${n.update.event_id}/updates`};
 if(n.resource_type==="judge_assignment")return {label:"Judging invitation",href:`/app/events/${n.resource_id}/judging`};
 if(n.resource_type==="team_invite"&&n.type==="invite_received")return {label:"Team invitation",href:"/invites"};
 if(n.resource_type==="team_invite"&&n.type==="invite_accepted")return {label:"Team invitation accepted",href:"/teams"};
 if(n.resource_type==="team_invite"&&n.type==="invite_declined")return {label:"Team invitation declined",href:"/teams"};
 return {label:n.type.replaceAll("_"," "),href:null};
}
