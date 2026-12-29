/** Error text is deliberately derived from the kind of failure, never from a
 * server exception, account identifier, or dynamic import URL. */
export function pageRecovery(status: number | null, message: string, pathname: string) {
 const login = /^\/auth(?:\/|$)/.test(pathname);
 if(status===401||login) return {title:"Sign in again",description:"Your session could not be continued. Return to sign in and try again.",primary:"Sign in",href:"/login",retry:false};
 if(status===403||status===404) return {title:"This page isn’t available",description:"It may have moved, or you may not have access to it. Return to your workspace or contact support if you need help.",primary:"Go to Hyfe",href:"/",retry:false};
 if(status===429) return {title:"Too many requests",description:"Wait a moment before trying again. No need to submit the same request repeatedly.",primary:"Reload page",href:null,retry:true};
 if(/failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed|chunkloaderror|loading chunk .+ failed|unable to preload css/i.test(message))return {title:"Hyfe has been updated",description:"Part of this page could not load. Reload to get the current version. Unsaved changes may be lost, so copy any work you can still access first.",primary:"Reload page",href:null,retry:true};
 return {title:"Something interrupted this page",description:"Try loading the page again. If you were saving something, check your workspace before repeating the action.",primary:"Reload page",href:null,retry:true};
}
export function safeRecoveryPath(pathname:string,search:string) {
 // Do not reproduce an external location or an OAuth callback query.
 if(!pathname.startsWith("/")||pathname.startsWith("//")||pathname.includes("\\")||/^\/auth(?:\/|$)/.test(pathname))return "/login";
 return pathname+(search.startsWith("?")?search:"");
}
