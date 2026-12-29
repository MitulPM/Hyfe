import {parseCookieHeader, serializeCookieHeader} from "@supabase/ssr";
import {parseMode,type WorkspaceMode,modeInfo} from "../../domain/workspace-mode";
import {participantEventSlug,workspaceLoginPath} from "../../domain/event-entry";
const cookieName="hyfe-workspace-intent";
export function loginIntent(request:Request):WorkspaceMode{return parseMode(new URL(request.url).searchParams.get("mode"))??"participant";}
export function loginEventIntent(request:Request,mode:WorkspaceMode){return participantEventSlug(mode,new URL(request.url).searchParams.get("event"));}
function cookieIntent(request:Request){
 const raw=parseCookieHeader(request.headers.get("Cookie")??"").find(c=>c.name===cookieName)?.value??"";
 const legacy=parseMode(raw);if(legacy)return {mode:legacy,event:null};
 const [kind,event,...extra]=raw.split(":");
 return {mode:"participant" as const,event:extra.length||kind!=="participant"?null:participantEventSlug("participant",event)};
}
export function callbackIntent(request:Request):WorkspaceMode{return cookieIntent(request).mode;}
export function callbackEventIntent(request:Request){return cookieIntent(request).event;}
export function intentCookie(request:Request,mode:WorkspaceMode|null,event?:unknown){
 const slug=mode?participantEventSlug(mode,event):null;
 return serializeCookieHeader(cookieName,mode?(slug?`${mode}:${slug}`:mode):"",{path:"/auth",httpOnly:true,secure:new URL(request.url).protocol==="https:",sameSite:"lax",maxAge:mode?600:0});
}
export function loginPath(mode:WorkspaceMode,error?:string,event?:unknown){return workspaceLoginPath(mode,event,error);}
export function modeDestination(mode:WorkspaceMode){return modeInfo[mode].home;}
