/** Mode is a destination, never authority. All privileged capabilities come
 * from the server's verified profile and active role grants. */
export const workspaceModes=["participant","organizer","recruiter","sponsor"] as const;
export type WorkspaceMode=typeof workspaceModes[number];
export type IdentityKind="student"|"organizer"|"recruiter"|"sponsor";
export const modeInfo={
 participant:{label:"Participant",home:"/app",headline:"Find your people. Build what comes next.",summary:"Discover events, form your team and share your projects."},
 organizer:{label:"Organizer",home:"/organize",headline:"Bring the whole event together.",summary:"Publish events, coordinate teams and report outcomes. Organizer access requires approval."},
 recruiter:{label:"Recruiter",home:"/recruit",headline:"Meet people through what they build.",summary:"Discover consented project evidence and propose interviews. Approved recruiters only."},
 sponsor:{label:"Sponsor",home:"/sponsor",headline:"Support the people doing the work.",summary:"Explore event opportunities and coordinate sponsorship interest. Approved sponsors only."},
} satisfies Record<WorkspaceMode,{label:string;home:string;headline:string;summary:string}>;
export function parseMode(value:unknown):WorkspaceMode|null{return typeof value==="string"&&workspaceModes.includes(value as WorkspaceMode)?value as WorkspaceMode:null;}
export function initialKind(mode:WorkspaceMode):Exclude<IdentityKind,"organizer"> {return mode==="recruiter"||mode==="sponsor"?mode:"student";}
export function isStudent(kind:unknown){return kind==="student"||kind==="organizer";}
export type ModeAccount={name:string;roles:string[];identityKind:IdentityKind|null;adultAttested?:boolean};
export function mayUseMode(account:ModeAccount,mode:WorkspaceMode){
 if(mode==="participant")return isStudent(account.identityKind);
 if(mode==="organizer")return isStudent(account.identityKind)&&account.roles.includes("organizer");
 // Active grants remain authoritative for existing manually-approved accounts;
 // identity mismatches require operator review, never self-service elevation.
 return account.roles.includes(mode);
}
export function mayRequestMode(account:ModeAccount,mode:WorkspaceMode){return mode==="organizer"?isStudent(account.identityKind):mode==="recruiter"||mode==="sponsor"?account.identityKind===mode:false;}
export function modeForLocation(path:string,search=""):WorkspaceMode {
 if(path==="/organize"||path.startsWith("/organize/")||path==="/app/organize"||path==="/events/create"||path.startsWith("/rubrics")||path.startsWith("/sponsor/tier"))return "organizer";
 if(path==="/recruit"||path.startsWith("/recruit/")||path.startsWith("/recruiter/"))return "recruiter";
 if(path==="/sponsor"||path.startsWith("/sponsor/"))return "sponsor";
 // Shared personal views reuse the verified actor's inbox/profile, but retain
 // the selected shell. This parameter has no effect on business authorization.
 const contextual=/^(\/events(?:\/[^/]+)?|\/teams(?:\/[^/]+)?|\/submissions(?:\/[^/]+)?|\/notifications|\/conversations(?:\/[^/]+)?|\/invites|\/app\/me|\/app\/settings|\/app\/inbox|\/reports|\/judge-invitations|\/score)$/.test(path);
 return contextual?parseMode(new URLSearchParams(search).get("workspace"))??"participant":"participant";
}
export function modeHref(path:string,mode:WorkspaceMode){const u=new URL(path,"https://hyfe.invalid");if(mode!=="participant")u.searchParams.set("workspace",mode);return u.pathname+u.search+u.hash;}
