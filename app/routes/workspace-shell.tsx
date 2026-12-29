import "../styles-workspace-base.css";
import "../styles-workspace.css";
import { Form, Link, NavLink, Outlet, redirect, useLoaderData, useLocation, useNavigation, useNavigate } from "react-router";
import { useEffect, useState, useRef, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { LayoutDashboard, CalendarDays, UsersRound, Mail, Code2, Bell, MessageSquare, BriefcaseBusiness, Handshake, ClipboardCheck, LogOut, Menu, X, ChevronRight, Compass, Settings, ArrowUpRight, Building2, Search, ArrowRight, type LucideIcon } from "lucide-react";
import { Brand } from "../components/brand";
import { getCurrentUser } from "../server/auth";
import {accountFromProfile} from "../server/auth/workspace";
import {getRelationshipCapabilities} from "../server/queries/relationship-capabilities";
import {closedRelationships,type RelationshipCapabilities} from "../domain/relationship-capabilities";
import {RelationshipContext} from "../components/relationship-context";
import {isStudent,mayUseMode,mayRequestMode,modeForLocation,modeInfo,modeHref,workspaceModes,type ModeAccount,type WorkspaceMode} from "../domain/workspace-mode";
const isPublic=(path:string)=>path==="/events"||(/^\/events\/[^/]+(?:\/results)?$/.test(path)&&path!=="/events/create")||path==="/jobs";
export async function loader({request}:{request:Request}){
 const url=new URL(request.url),path=url.pathname.replace(/\.data$/,""),mode=modeForLocation(path,url.search);
 const publicPage=isPublic(path);
 if(publicPage&&!request.headers.get("Cookie")?.includes("auth-token"))return {account:null,capabilities:closedRelationships};
 const [auth,capabilities]=await Promise.all([getCurrentUser(request),getRelationshipCapabilities(request)]);
 if(!auth.user){if(publicPage)return {account:null,capabilities:closedRelationships};throw redirect("/login/"+mode);}
 if(!auth.profile)throw new Response("Account details unavailable",{status:503});
 const account=accountFromProfile(auth.profile);
 if(!account.adultAttested){if(publicPage)return {account:null,capabilities:closedRelationships};throw redirect("/onboarding?mode="+mode);}
 const approvalHome=path===modeInfo[mode].home&&mode!=="participant";
 if(!publicPage&&!approvalHome&&!mayUseMode(account,mode)){
  const target=mode==="participant"&&account.identityKind==="recruiter"?"/recruit":mode==="participant"&&account.identityKind==="sponsor"?"/sponsor":modeInfo[mode].home;
  throw redirect(target);
 }
 if(!publicPage&&mode==="participant"&&!isStudent(account.identityKind))throw redirect(account.identityKind==="sponsor"?"/sponsor":"/recruit");
 return {account,capabilities};
}
type Destination={to:string;label:string;icon:LucideIcon;end?:boolean};
type Account=ModeAccount;
export function workspaceDestinations(account:Account,mode:WorkspaceMode,capabilities:RelationshipCapabilities=closedRelationships){
 const home={to:modeInfo[mode].home,label:"Overview",icon:LayoutDashboard,end:true};
 if(!mayUseMode(account,mode))return [{title:"Workspace",links:[home]}];
 const shared:Destination[]=[{to:modeHref("/conversations",mode),label:"Messages",icon:MessageSquare},{to:modeHref("/notifications",mode),label:"Notifications",icon:Bell}];
 const work:Destination[]=mode==="participant"?[home,{to:"/events",label:"Discover",icon:Compass,end:true},{to:"/app/events",label:"My events",icon:CalendarDays},{to:"/teams",label:"Teams",icon:UsersRound},{to:"/app/submissions",label:"Projects",icon:Code2},{to:"/app/judging",label:"Judging",icon:ClipboardCheck}]:mode==="organizer"?[home,{to:"/organize/events",label:"My events",icon:CalendarDays},{to:"/organize/events/new",label:"Create event",icon:Building2}]:[home,{to:modeHref("/events",mode),label:"Discover events",icon:Compass,end:true},{to:mode==="recruiter"?"/recruiter/profile":"/sponsor/profile",label:"Professional profile",icon:Building2}];
 if(mode==="participant"&&capabilities.recruiting)work.push({to:"/app/interviews",label:"Interviews",icon:BriefcaseBusiness});
 if(mode==="recruiter"&&capabilities.recruiting)work.splice(1,0,{to:"/recruit/talent",label:"Talent",icon:UsersRound},{to:"/recruit/pipeline",label:"Pipeline",icon:BriefcaseBusiness});
 if(mode==="sponsor"&&capabilities.sponsorship)work.splice(1,0,{to:"/sponsor/events",label:"Opportunities",icon:Compass},{to:"/sponsor/interests",label:"Interests",icon:Handshake});
 return [{title:"Workspace",links:work},{title:"Inbox",links:mode==="participant"?[{to:"/invites",label:"Invitations",icon:Mail},...shared]:shared}];
}
function NavItems({groups,onSelect}:{groups:ReturnType<typeof workspaceDestinations>;onSelect?:()=>void}){return <nav className="workspace-nav" aria-label="Workspace navigation">{groups.map(group=><div key={group.title} className="workspace-nav-group"><p className="nav-group-title">{group.title}</p>{group.links.map(l=><NavLink prefetch="intent" key={l.to} to={l.to} end={l.end} onClick={onSelect} className={({isActive,isPending})=>`workspace-link ${isActive?"active":""}${isPending?" pending":""}`}><l.icon strokeWidth={1.65}/><span>{l.label}</span></NavLink>)}</div>)}</nav>}
function Sidebar({account,initials,groups,mode,onSelect,preview=false}:{account:Account;initials:string;groups:ReturnType<typeof workspaceDestinations>;mode:WorkspaceMode;onSelect?:()=>void;preview?:boolean}){return <><div className="sidebar-brand-row"><Brand to={modeInfo[mode].home}/></div><Link prefetch="intent" to={modeHref("/app/me",mode)} onClick={onSelect} className="workspace-context"><span className="workspace-avatar">{initials}</span><span><strong>{account.name}</strong><small>{modeInfo[mode].label}</small></span><ChevronRight size={15}/></Link>{!preview&&<div className="workspace-mode-switch">{workspaceModes.filter(m=>m!==mode&&(mayUseMode(account,m)||mayRequestMode(account,m))).map(m=><Link key={m} to={modeInfo[m].home} onClick={onSelect}>{modeInfo[m].label}<ArrowRight size={14}/></Link>)}</div>}<NavItems groups={groups} onSelect={onSelect}/><div className="workspace-sidebar-footer"><NavLink prefetch="intent" to={modeHref("/app/me",mode)} onClick={onSelect} className={({isActive,isPending})=>`workspace-link ${isActive?"active":""}${isPending?" pending":""}`}><Settings size={19}/>Account settings</NavLink>{!preview&&<><Link to="/" className="workspace-link" onClick={onSelect}><ArrowUpRight size={19}/>Hyfe website</Link><Form method="post" action="/auth/logout"><button className="workspace-link w-full" type="submit"><LogOut size={19}/>Sign out</button></Form></>}</div></>}
export function WorkspaceFrame({account,children,preview=false,previewMode,capabilities=closedRelationships}:{account:Account|null;children:ReactNode;preview?:boolean;previewMode?:WorkspaceMode;capabilities?:RelationshipCapabilities}){
 const location=useLocation(), navigation=useNavigation(),navigate=useNavigate();const searchInput=useRef<HTMLInputElement>(null);const [open,setOpen]=useState(false),[searchOpen,setSearchOpen]=useState(false),[query,setQuery]=useState("");
 useEffect(()=>{setOpen(false);setSearchOpen(false)},[location.pathname]);
 useEffect(()=>{if(!account)return;const handle=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();setSearchOpen(v=>!v)}};window.addEventListener("keydown",handle);return()=>window.removeEventListener("keydown",handle)},[account]);
 if(!account)return <div className="hyfe-public hyfe-product-theme"><header className="hyfe-public-header"><Brand/><nav aria-label="Public navigation"><Link prefetch="intent" to="/events">Events</Link><Link prefetch="intent" to="/login" className="ButtonTrigger">Sign in</Link></nav></header>{children}</div>;
 const requestedMode=previewMode??modeForLocation(location.pathname,location.search);const mode=mayUseMode(account,requestedMode)||location.pathname===modeInfo[requestedMode].home?requestedMode:account.identityKind==="sponsor"?"sponsor":account.identityKind==="recruiter"?"recruiter":"participant";const settings:Destination={to:modeHref("/app/me",mode),label:"Account settings",icon:Settings};const groups=workspaceDestinations(account,mode,capabilities),links=[...groups.flatMap(g=>g.links),settings];
 const current=links.filter(l=>location.pathname===l.to.split("?")[0]||(!l.end&&location.pathname.startsWith(l.to.split("?")[0]+"/"))).sort((a,b)=>b.to.length-a.to.length)[0];
 const label=location.pathname.endsWith("/judging")?"Judging":location.pathname.endsWith("/outcomes")?"Event outcomes":(/^\/(app|organize)\/events\/[^/]+$/.test(location.pathname))?"Event workspace":current?.label??(location.pathname.startsWith("/events/")?"Event details":"Workspace");
 const initials=account.name.trim().split(/\s+/).map(x=>x[0]).slice(0,2).join("").toUpperCase()||"P";
 const matches=links.filter(l=>l.label.toLowerCase().includes(query.trim().toLowerCase()));
 return <RelationshipContext.Provider value={capabilities}><div className="hyfe-workspace hyfe-product-theme">
  <aside className="workspace-sidebar" id="workspace-navigation"><Sidebar {...{account,initials,groups,mode,preview}}/></aside>
  <div className="workspace-content"><header className="workspace-top"><div className="workspace-crumb">
   <Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Trigger asChild><button type="button" className="mobile-nav-toggle" aria-label="Open navigation"><Menu size={22}/></button></Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="hyfe-dialog-overlay"/><Dialog.Content className="hyfe-product-theme hyfe-mobile-drawer"><Dialog.Title className="sr-only">Workspace navigation</Dialog.Title><Dialog.Description className="sr-only">Go to a section of your workspace.</Dialog.Description><Dialog.Close className="drawer-close" aria-label="Close navigation"><X size={22}/></Dialog.Close><Sidebar {...{account,initials,groups,mode,preview}} onSelect={()=>setOpen(false)}/></Dialog.Content></Dialog.Portal></Dialog.Root>
   <span>{modeInfo[mode].label}</span><ChevronRight size={14}/><strong>{label}</strong></div>
   <div className="workspace-top-actions"><Dialog.Root open={searchOpen} onOpenChange={v=>{setSearchOpen(v);if(!v)setQuery("")}}><Dialog.Trigger asChild><button type="button" className="workspace-command-trigger" aria-label="Find a workspace page"><Search size={17}/><span>Go to…</span><kbd>Ctrl K</kbd></button></Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="hyfe-dialog-overlay"/><Dialog.Content className="hyfe-product-theme hyfe-command" onOpenAutoFocus={e=>{e.preventDefault();searchInput.current?.focus()}}><Dialog.Title>Go to a page</Dialog.Title><Dialog.Description className="sr-only">Find an available destination in your workspace.</Dialog.Description><Dialog.Close className="drawer-close" aria-label="Close search"><X size={20}/></Dialog.Close><div className="command-field"><Search size={19}/><input ref={searchInput} onKeyDown={e=>{if(e.key==="Enter"&&matches.length===1){e.preventDefault();setSearchOpen(false);setQuery("");navigate(matches[0].to)}}} aria-label="Filter workspace pages" placeholder="Search pages…" value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="command-results">{matches.length?matches.map(l=><Link key={l.to} to={l.to} onClick={()=>{setSearchOpen(false);setQuery("")}}><l.icon size={19}/><span>{l.label}</span><ArrowRight size={15}/></Link>):<p>No matching pages. Try a different word.</p>}</div><small className="command-hint">Esc to close · Tab to navigate</small></Dialog.Content></Dialog.Portal></Dialog.Root><Link className="icon-action" to={modeHref("/notifications",mode)} aria-label="Notifications"><Bell size={19}/></Link><Link className="workspace-avatar" to={modeHref("/app/me",mode)} aria-label="Account settings">{initials}</Link></div>
   {navigation.state!=="idle"&&<div className="workspace-progress" role="status" aria-label="Loading page"/>}</header><div className="workspace-body" aria-busy={navigation.state!=="idle"}>{account.restricted&&<div className="dashboard pb-0" role="status"><div className="dash-panel"><strong>Account interactions restricted</strong><p className="settings-caption">You can still access existing records, withdraw privacy consent or contact support.</p><Link to="/support" className="workspace-secondary inline-flex">Contact support</Link></div></div>}{children}</div></div></div></RelationshipContext.Provider>;
}
export default function WorkspaceShell(){const {account,capabilities}=useLoaderData<typeof loader>();return <WorkspaceFrame account={account} capabilities={capabilities}><Outlet/></WorkspaceFrame>}
