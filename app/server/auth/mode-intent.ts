import {parseCookieHeader, serializeCookieHeader} from "@supabase/ssr";
import {parseMode,type WorkspaceMode,modeInfo} from "../../domain/workspace-mode";
const cookieName="hyfe-workspace-intent";
export function loginIntent(request:Request):WorkspaceMode{return parseMode(new URL(request.url).searchParams.get("mode"))??"participant";}
export function callbackIntent(request:Request):WorkspaceMode{return parseMode(parseCookieHeader(request.headers.get("Cookie")??"").find(c=>c.name===cookieName)?.value)??"participant";}
export function intentCookie(request:Request,mode:WorkspaceMode|null){return serializeCookieHeader(cookieName,mode??"",{path:"/auth",httpOnly:true,secure:new URL(request.url).protocol==="https:",sameSite:"lax",maxAge:mode?600:0});}
export function loginPath(mode:WorkspaceMode,error?:string){return `/login/${mode}${error?`?error=${encodeURIComponent(error)}`:""}`;}
export function modeDestination(mode:WorkspaceMode){return modeInfo[mode].home;}
