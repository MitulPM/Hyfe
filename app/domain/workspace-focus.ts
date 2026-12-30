import {submissionWindowAvailable,teamFormationAvailable,type LifecycleEvent} from "./event-journey";
import type {EventOperations} from "./event-operations";
export type FocusAction={label:string;to:string};
export type ProjectFocus={id:string;title:string;status:string;team_id:string;event_id:string};
export function participantFocus({event,team,project,projectError,teamError,now}:{event:LifecycleEvent;team?:{id:string;name:string};project?:ProjectFocus;projectError:boolean;teamError:boolean;now:number}):FocusAction{
 const root=`/app/events/${event.id}`;
 if(event.cancelled_at||teamError||projectError)return {label:"Open event workspace",to:root};
 if(event.ends_at&&Date.parse(event.ends_at)<=now)return {label:"View outcomes",to:root+"/outcomes"};
 if(!team)return teamFormationAvailable(event,now)?{label:"Form your team",to:`/teams/create?event=${event.id}`}:{label:"Open event workspace",to:root};
 if(project)return {label:project.status==="draft"&&submissionWindowAvailable(event,now)?"Continue project":"View project",to:`/submissions/${project.id}`};
 if(submissionWindowAvailable(event,now))return {label:"Create project draft",to:`/submissions/create?event=${event.id}&team=${team.id}`};
 return {label:"Open team",to:`/teams/${team.id}`};
}
export function organizerFocus(event:LifecycleEvent,operations:EventOperations|null,now:number):FocusAction{
 const root=`/organize/events/${event.id}`;
 if(event.cancelled_at)return {label:"View event history",to:root};
 if(!event.published_at)return {label:"Review draft",to:root};
 if(event.ends_at&&Date.parse(event.ends_at)<=now)return {label:"Review outcomes",to:root+"/outcomes"};
 if(operations?.participants_without_team)return {label:"Review unassigned participants",to:root+"/people?status=without_team"};
 if(operations?.projects_draft)return {label:"Review project drafts",to:`/submissions?event=${event.id}&workspace=organizer&status=draft`};
 return {label:"Open event workspace",to:root};
}
