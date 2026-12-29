import type {WorkspaceMode} from "./workspace-mode";

/** Only a published-event slug can be carried through sign-in, never a URL. */
export function eventEntrySlug(value:unknown):string|null {
 return typeof value==="string"&&/^(?=.*[a-z0-9])[a-z0-9-]{1,100}$/i.test(value)&&value.toLowerCase()!=="create"?value:null;
}
export function participantEventSlug(mode:WorkspaceMode,value:unknown){return mode==="participant"?eventEntrySlug(value):null;}
export function publicEventPath(value:unknown){const slug=eventEntrySlug(value);return slug?`/events/${slug}`:null;}
export function workspaceLoginPath(mode:WorkspaceMode,event?:unknown,error?:string){
 const params=new URLSearchParams();if(error)params.set("error",error);const slug=participantEventSlug(mode,event);if(slug)params.set("event",slug);
 return `/login/${mode}${params.size?`?${params}`:""}`;
}
export function workspaceOAuthPath(mode:WorkspaceMode,event?:unknown){const params=new URLSearchParams({mode});const slug=participantEventSlug(mode,event);if(slug)params.set("event",slug);return `/auth/login?${params}`;}
export function workspaceOnboardingPath(mode:WorkspaceMode,event?:unknown){const params=new URLSearchParams({mode});const slug=participantEventSlug(mode,event);if(slug)params.set("event",slug);return `/onboarding?${params}`;}
