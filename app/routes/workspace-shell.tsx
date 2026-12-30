import "../styles-workspace-base.css";
import "../styles-workspace.css";
import "../design-system/carbon.css";
import "../styles-carbon-shell.css";
import "../styles-carbon-polish.css";
import {useCarbonPress} from "../design-system/press";
import {OverlayPortalProvider} from "../components/ui/overlay";
import {pageRecovery,safeRecoveryPath} from "../domain/page-recovery";
import {PageContainer,PageHeader} from "../components/patterns";
import {WorkspacePresentationContext,WorkspaceModePresentationContext} from "../components/workspace-presentation";
import { Form, Link, NavLink, Outlet, redirect, useLoaderData, useLocation, useNavigation, useNavigate, useRouteError, useRouteLoaderData, isRouteErrorResponse } from "react-router";
import { useEffect, useState, useRef, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { LayoutDashboard, CalendarDays, UsersRound, Mail, Code2, Bell, MessageSquare, BriefcaseBusiness, Handshake, ClipboardCheck, LogOut, Menu, X, ChevronRight, Compass, Settings, ArrowUpRight, Building2, Search, ArrowRight, ChevronDown, CircleHelp, type LucideIcon } from "lucide-react";
import { Brand } from "../components/brand";
import { getCurrentUser } from "../server/auth";
import {accountFromProfile} from "../server/auth/workspace";
import {getRelationshipSnapshot} from "../server/queries/relationship-capabilities";
import {closedRelationships,unavailableRelationships,availabilityFromCapabilities,type RelationshipAvailability,type RelationshipCapabilities} from "../domain/relationship-capabilities";
import {RelationshipContext,RelationshipAvailabilityContext} from "../components/relationship-context";
import {isStudent,mayUseMode,mayRequestMode,modeForLocation,modeInfo,modeHref,workspaceModes,type ModeAccount,type WorkspaceMode} from "../domain/workspace-mode";
const isPublic=(path:string)=>path==="/events"||(/^\/events\/[^/]+(?:\/results)?$/.test(path)&&path!=="/events/create")||path==="/jobs";
export async function loader({request}:{request:Request}){
 const url=new URL(request.url),path=url.pathname.replace(/\.data$/,""),mode=modeForLocation(path,url.search);
 const publicPage=isPublic(path);
 if(publicPage&&!request.headers.get("Cookie")?.includes("auth-token"))return {account:null,capabilities:closedRelationships,availability:unavailableRelationships};
 const [auth,snapshot]=await Promise.all([getCurrentUser(request),getRelationshipSnapshot(request)]);const {capabilities,availability}=snapshot;
 if(!auth.user){if(publicPage)return {account:null,capabilities:closedRelationships,availability:unavailableRelationships};throw redirect("/login/"+mode);}
 if(!auth.profile)throw new Response("Account details unavailable",{status:503});
 const account=accountFromProfile(auth.profile);
 if(!account.adultAttested){if(publicPage)return {account:null,capabilities:closedRelationships,availability:unavailableRelationships};throw redirect("/onboarding?mode="+mode);}
 const approvalHome=path===modeInfo[mode].home&&mode!=="participant";
 if(!publicPage&&!approvalHome&&!mayUseMode(account,mode)){
  const target=mode==="participant"&&account.identityKind==="recruiter"?"/recruit":mode==="participant"&&account.identityKind==="sponsor"?"/sponsor":modeInfo[mode].home;
  throw redirect(target);
 }
 if(!publicPage&&mode==="participant"&&!isStudent(account.identityKind))throw redirect(account.identityKind==="sponsor"?"/sponsor":"/recruit");
 return {account,capabilities,availability};
}
type Destination={to:string;label:string;icon:LucideIcon;end?:boolean};
type Account=ModeAccount;
export function workspaceDestinations(account:Account,mode:WorkspaceMode,capabilities:RelationshipCapabilities=closedRelationships,availability:RelationshipAvailability=availabilityFromCapabilities(capabilities)){
 const home={to:modeInfo[mode].home,label:mode==="participant"?"Today":"Overview",icon:LayoutDashboard,end:true};
 if(!mayUseMode(account,mode))return [{title:"Workspace",links:[home]}];
 const shared:Destination[]=[{to:modeHref("/conversations",mode),label:"Messages",icon:MessageSquare},{to:modeHref("/notifications",mode),label:"Notifications",icon:Bell}];
 const work:Destination[]=mode==="participant"?[home,{to:"/events",label:"Discover",icon:Compass,end:true},{to:"/app/events",label:"My events",icon:CalendarDays},{to:"/teams",label:"Teams",icon:UsersRound},{to:"/app/submissions",label:"Projects",icon:Code2},{to:"/app/judging",label:"Judging",icon:ClipboardCheck}]:mode==="organizer"?[home,{to:"/organize/events",label:"My events",icon:CalendarDays},{to:"/organize/events/new",label:"Create event",icon:Building2}]:[home,{to:modeHref("/events",mode),label:"Discover events",icon:Compass,end:true},{to:mode==="recruiter"?"/recruiter/profile":"/sponsor/profile",label:"Professional profile",icon:Building2}];
 if(mode==="participant"&&(capabilities.recruiting||availability.recruiting==="closed"))work.push({to:"/app/interviews",label:"Interviews",icon:BriefcaseBusiness},{to:"/app/talent-evidence",label:"Project evidence",icon:ClipboardCheck});
 if(mode==="recruiter"){if(capabilities.recruiting)work.splice(1,0,{to:"/recruit/talent",label:"Talent",icon:UsersRound});if(capabilities.recruiting||availability.recruiting==="closed")work.splice(capabilities.recruiting?2:1,0,{to:"/recruit/pipeline",label:capabilities.recruiting?"Pipeline":"Interview history",icon:BriefcaseBusiness});}
 if(mode==="sponsor"){if(capabilities.sponsorship)work.splice(1,0,{to:"/sponsor/events",label:"Opportunities",icon:Compass});if(capabilities.sponsorship||availability.sponsorship==="closed")work.splice(capabilities.sponsorship?2:1,0,{to:"/sponsor/interests",label:capabilities.sponsorship?"Interests":"Interest history",icon:Handshake});}
 return [{title:"Workspace",links:work},{title:"Inbox",links:mode==="participant"?[{to:"/invites",label:"Invitations",icon:Mail},...shared]:shared}];
}
function NavItems({groups,onSelect}:{groups:ReturnType<typeof workspaceDestinations>;onSelect?:()=>void}){return <nav className="workspace-nav" aria-label="Workspace navigation">{groups.map(group=><div key={group.title} className="workspace-nav-group"><p className="nav-group-title">{group.title}</p>{group.links.map(l=><NavLink key={l.to} to={l.to} end={l.end} onClick={onSelect} className={({isActive,isPending})=>`workspace-link ${isActive?"active":""}${isPending?" pending":""}`}><l.icon strokeWidth={1.65}/><span>{l.label}</span></NavLink>)}</div>)}</nav>}
function Sidebar({groups,mode,onSelect}:{groups:ReturnType<typeof workspaceDestinations>;mode:WorkspaceMode;onSelect?:()=>void}){
 return <><div className="sidebar-brand-row"><Brand to={modeInfo[mode].home}/></div><div className="carbon-role-label">{modeInfo[mode].label} workspace</div><NavItems groups={groups} onSelect={onSelect}/></>;
}
function AccountMenu({account,initials,mode,preview}:{account:Account;initials:string;mode:WorkspaceMode;preview:boolean}){
 const details=useRef<HTMLDetailsElement>(null),trigger=useRef<HTMLElement>(null);const location=useLocation();
 const close=()=>{if(details.current)details.current.open=false};
 useEffect(()=>{close()},[location.pathname,location.search]);
 useEffect(()=>{const handle=(e:PointerEvent)=>{if(details.current?.open&&e.target instanceof Node&&!details.current.contains(e.target))close()};document.addEventListener("pointerdown",handle);return()=>document.removeEventListener("pointerdown",handle)},[]);
 return <details className="carbon-account-menu" ref={details} onKeyDown={e=>{if(e.key==="Escape"&&details.current?.open){e.preventDefault();e.stopPropagation();close();trigger.current?.focus()}}}><summary ref={trigger} aria-label="Account and workspace"><span className="workspace-avatar" aria-hidden="true">{initials}</span><span className="carbon-account-name">{account.name}</span><ChevronDown size={15} aria-hidden="true"/></summary><div className="carbon-account-panel"><div className="carbon-menu-identity"><strong>{account.name}</strong><span>{modeInfo[mode].label}</span></div>{!preview&&workspaceModes.filter(m=>m!==mode&&(mayUseMode(account,m)||mayRequestMode(account,m))).map(m=><Link key={m} to={modeInfo[m].home} onClick={close}><span>{mayUseMode(account,m)?modeInfo[m].label:`Request ${modeInfo[m].label.toLowerCase()} access`}</span><ArrowRight size={15}/></Link>)}<Link to={modeHref("/app/me",mode)} onClick={close}><Settings size={17}/> Account settings</Link>{!preview&&<><Link to={modeHref("/support",mode)} onClick={close}><CircleHelp size={17}/> Help and support</Link><Link to="/" onClick={close}><ArrowUpRight size={17}/> Hyfe website</Link><Form method="post" action="/auth/logout"><button type="submit"><LogOut size={17}/> Sign out</button></Form></>}</div></details>;
}
export function WorkspaceFrame({account,children,preview=false,previewMode,capabilities=closedRelationships,availability=availabilityFromCapabilities(capabilities)}:{account:Account|null;children:ReactNode;preview?:boolean;previewMode?:WorkspaceMode;capabilities?:RelationshipCapabilities;availability?:RelationshipAvailability}){
 const location=useLocation(), navigation=useNavigation(),navigate=useNavigate();const carbonPress=useCarbonPress();const searchInput=useRef<HTMLInputElement>(null);const [portalRoot,setPortalRoot]=useState<HTMLDivElement|null>(null);const [open,setOpen]=useState(false),[searchOpen,setSearchOpen]=useState(false),[query,setQuery]=useState("");
 useEffect(()=>{setOpen(false);setSearchOpen(false);setQuery("")},[location.pathname,location.search]);
 useEffect(()=>{if(!account)return;const handle=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"&&!e.isComposing&&(!preview||portalRoot?.closest(".lab-preview")?.contains(document.activeElement))){e.preventDefault();setSearchOpen(v=>!v)}};window.addEventListener("keydown",handle);return()=>window.removeEventListener("keydown",handle)},[account,preview,portalRoot]);
 if(!account)return <div className="hyfe-public hyfe-product-theme"><header className="hyfe-public-header"><Brand/><nav aria-label="Public navigation"><Link prefetch="intent" to="/events">Events</Link><Link prefetch="intent" to="/login" className="ButtonTrigger">Sign in</Link></nav></header>{children}</div>;
 const requestedMode=previewMode??modeForLocation(location.pathname,location.search);const mode=mayUseMode(account,requestedMode)||location.pathname===modeInfo[requestedMode].home?requestedMode:account.identityKind==="sponsor"?"sponsor":account.identityKind==="recruiter"?"recruiter":"participant";const settings:Destination={to:modeHref("/app/me",mode),label:"Account settings",icon:Settings};const groups=workspaceDestinations(account,mode,capabilities,availability),links=[...groups.flatMap(g=>g.links),settings];
 const current=links.filter(l=>location.pathname===l.to.split("?")[0]||(!l.end&&location.pathname.startsWith(l.to.split("?")[0]+"/"))).sort((a,b)=>b.to.length-a.to.length)[0];
 const eventSection=/^\/(app|organize)\/events\/[^/]+(?:\/(people|updates|judging|outcomes|sponsorship|edit))?(?:\/|$)/.exec(location.pathname);const sectionLabels:Record<string,string>={people:"People",updates:"Updates",judging:"Judging",outcomes:"Event outcomes",sponsorship:"Sponsorship",edit:"Edit draft"};
 const label=eventSection&&location.pathname!=="/organize/events/new"?(eventSection[2]?sectionLabels[eventSection[2]]:"Event workspace"):current?.label??(location.pathname.startsWith("/events/")?"Event details":"Workspace");
 const initials=account.name.trim().split(/\s+/).map(x=>x[0]).slice(0,2).join("").toUpperCase()||"P";
 const matches=links.filter(l=>l.label.toLowerCase().includes(query.trim().toLowerCase()));
 return <RelationshipContext.Provider value={capabilities}><RelationshipAvailabilityContext.Provider value={availability}><WorkspacePresentationContext.Provider value={true}><WorkspaceModePresentationContext.Provider value={{mode,allowed:!!account.adultAttested&&mayUseMode(account,mode)}}><OverlayPortalProvider container={portalRoot}><div className="hyfe-workspace hyfe-product-theme hyfe-carbon" {...carbonPress}>
  <a className="carbon-skip" href="#workspace-task-content">Skip to workspace content</a>
  <aside className="workspace-sidebar" id="workspace-navigation"><Sidebar {...{groups,mode}}/></aside>
  <div className="workspace-content"><header className="workspace-top"><div className="workspace-crumb">
   <Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Trigger asChild><button type="button" className="mobile-nav-toggle" aria-label="Open navigation"><Menu size={22}/></button></Dialog.Trigger>{portalRoot&&<Dialog.Portal container={portalRoot}><Dialog.Overlay className="hyfe-dialog-overlay"/><Dialog.Content className="hyfe-product-theme hyfe-carbon hyfe-mobile-drawer" {...carbonPress}><Dialog.Title className="sr-only">Workspace navigation</Dialog.Title><Dialog.Description className="sr-only">Go to a section of your workspace.</Dialog.Description><Dialog.Close className="drawer-close" aria-label="Close navigation"><X size={22}/></Dialog.Close><Sidebar {...{groups,mode}} onSelect={()=>setOpen(false)}/></Dialog.Content></Dialog.Portal>}</Dialog.Root>
   <span>{modeInfo[mode].label}</span><ChevronRight size={14}/><strong>{label}</strong></div>
   <div className="workspace-top-actions"><Dialog.Root open={searchOpen} onOpenChange={v=>{setSearchOpen(v);if(!v)setQuery("")}}><Dialog.Trigger asChild><button type="button" className="workspace-command-trigger" aria-label="Find a workspace page"><Search size={17}/><span>Go to…</span><kbd>Ctrl K</kbd></button></Dialog.Trigger>{portalRoot&&<Dialog.Portal container={portalRoot}><Dialog.Overlay className="hyfe-dialog-overlay"/><Dialog.Content className="hyfe-product-theme hyfe-carbon hyfe-command" {...carbonPress} onOpenAutoFocus={e=>{e.preventDefault();searchInput.current?.focus()}}><Dialog.Title>Go to a page</Dialog.Title><Dialog.Description className="sr-only">Find an available destination in your workspace.</Dialog.Description><Dialog.Close className="drawer-close" aria-label="Close search"><X size={20}/></Dialog.Close><div className="command-field"><Search size={19}/><input ref={searchInput} onKeyDown={e=>{if(e.key==="Enter"&&matches.length===1){e.preventDefault();setSearchOpen(false);setQuery("");navigate(matches[0].to)}}} aria-label="Filter workspace pages" placeholder="Search pages…" value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="command-results">{matches.length?matches.map(l=><Link key={l.to} to={l.to} onClick={()=>{setSearchOpen(false);setQuery("")}}><l.icon size={19}/><span>{l.label}</span><ArrowRight size={15}/></Link>):<p>No matching pages. Try a different word.</p>}</div><small className="command-hint">Esc to close · Tab to navigate</small></Dialog.Content></Dialog.Portal>}</Dialog.Root><Link className="icon-action" to={modeHref("/notifications",mode)} aria-label="Notifications"><Bell size={19}/></Link><AccountMenu {...{account,initials,mode,preview}}/></div>
   {navigation.state!=="idle"&&<div className="workspace-progress" role="status" aria-label="Loading page"/>}</header><div className="workspace-body" id="workspace-task-content" tabIndex={-1} aria-busy={navigation.state!=="idle"}>{account.restricted&&<div className="dashboard pb-0" role="status"><div className="dash-panel"><strong>Account interactions restricted</strong><p className="settings-caption">You can still access existing records, withdraw privacy consent or contact support.</p><Link to="/support" className="workspace-secondary inline-flex">Contact support</Link></div></div>}{children}</div></div><div ref={setPortalRoot} className="carbon-portal-root"/></div></OverlayPortalProvider></WorkspaceModePresentationContext.Provider></WorkspacePresentationContext.Provider></RelationshipAvailabilityContext.Provider></RelationshipContext.Provider>;
}
export default function WorkspaceShell(){const {account,capabilities,availability}=useLoaderData<typeof loader>();return <WorkspaceFrame account={account} capabilities={capabilities} availability={availability}><Outlet/></WorkspaceFrame>}

/** A failed child route can keep the verified workspace chrome. A failed shell
 * or guest/auth boundary falls back to the root, never invents a current actor. */
export function ErrorBoundary(){
 const err=useRouteError(),location=useLocation(),d=useRouteLoaderData<typeof loader>("routes/workspace-shell");
 if(!d?.account)throw err;
 const status=isRouteErrorResponse(err)?err.status:null;const recovery=pageRecovery(status,err instanceof Error?err.message:"",location.pathname);
 const requested=modeForLocation(location.pathname,location.search),mode=mayUseMode(d.account,requested)?requested:d.account.identityKind==="recruiter"?"recruiter":d.account.identityKind==="sponsor"?"sponsor":"participant";
 const safeReturn=status===403||status===404;
 return <WorkspaceFrame account={d.account} capabilities={d.capabilities} availability={d.availability}><PageContainer measure="reading"><PageHeader title={recovery.title} description={recovery.description}/><div className="carbon-event-actions">{safeReturn?<Link className="ButtonTrigger" to={modeInfo[mode].home}>Return to workspace</Link>:<a className="ButtonTrigger" href={status===401?"/login/"+mode:recovery.href??safeRecoveryPath(location.pathname,location.search)}>{recovery.primary}</a>}<Link className="workspace-secondary" to="/support">Contact support</Link></div></PageContainer></WorkspaceFrame>;
}
