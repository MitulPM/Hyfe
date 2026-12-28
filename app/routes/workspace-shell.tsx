import "../styles-workspace-base.css";
import "../styles-workspace.css";
import { Form, Link, NavLink, Outlet, redirect, useLoaderData, useLocation, useNavigation, useNavigate } from "react-router";
import { useEffect, useState, useRef, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { LayoutDashboard, CalendarDays, UsersRound, Mail, Code2, Bell, MessageSquare, BriefcaseBusiness, Handshake, ClipboardCheck, LogOut, Menu, X, ChevronRight, Compass, Settings, ArrowUpRight, Building2, Search, ArrowRight, type LucideIcon } from "lucide-react";
import { Brand } from "../components/brand";
import { getCurrentUser } from "../server/auth";
const isPublic=(path:string)=>path==="/events"||(/^\/events\/[^/]+$/.test(path)&&path!=="/events/create")||path==="/jobs"||path==="/event/sponsors";
export async function loader({request}:{request:Request}){
 const publicPage=isPublic(new URL(request.url).pathname);
 if(publicPage&&!request.headers.get("Cookie")?.includes("auth-token"))return {account:null};
 const auth=await getCurrentUser(request);
 if(!auth.user){if(publicPage)return {account:null};throw redirect("/login");}
 const grants=(auth.profile?.role_grants??[]) as {role:string;revoked_at:string|null}[];
 return {account:{name:String(auth.profile?.display_name??"Participant"),roles:grants.filter(g=>g.revoked_at===null).map(g=>g.role)}};
}
type Destination={to:string;label:string;icon:LucideIcon;end?:boolean};
type Account={name:string;roles:string[]};
const work:Destination[]=[{to:"/app",label:"Overview",icon:LayoutDashboard,end:true},{to:"/events",label:"Discover",icon:Compass,end:true},{to:"/app/events",label:"My events",icon:CalendarDays},{to:"/teams",label:"Teams",icon:UsersRound},{to:"/app/submissions",label:"Projects",icon:Code2}];
const inbox:Destination[]=[{to:"/invites",label:"Invitations",icon:Mail},{to:"/conversations",label:"Messages",icon:MessageSquare},{to:"/notifications",label:"Notifications",icon:Bell}];
const settings:Destination={to:"/app/me",label:"Account settings",icon:Settings};
export function workspaceDestinations(roles:string[]){
 const eventRoles:Destination[]=[{to:"/app/organize",label:"Organize events",icon:Building2},{to:"/app/judging",label:"Judging",icon:ClipboardCheck}];
 if(roles.includes("recruiter"))eventRoles.push({to:"/recruiter/profile",label:"Recruiting",icon:BriefcaseBusiness},{to:"/recruiter/interviews",label:"Interviews",icon:CalendarDays},{to:"/recruiter/jobs",label:"Job postings",icon:BriefcaseBusiness});
 if(roles.includes("sponsor"))eventRoles.push({to:"/sponsor/profile",label:"Sponsorship",icon:Handshake},{to:"/sponsor/booths",label:"My booths",icon:Building2},{to:"/sponsor/leads",label:"Leads",icon:UsersRound});
 return [{title:"Workspace",links:work},{title:"Inbox",links:inbox},{title:"Event operations",links:eventRoles}];
}
function NavItems({groups,onSelect}:{groups:ReturnType<typeof workspaceDestinations>;onSelect?:()=>void}){return <nav className="workspace-nav" aria-label="Workspace navigation">{groups.map(group=><div key={group.title} className="workspace-nav-group"><p className="nav-group-title">{group.title}</p>{group.links.map(l=><NavLink prefetch="intent" key={l.to} to={l.to} end={l.end} onClick={onSelect} className={({isActive,isPending})=>`workspace-link ${isActive?"active":""}${isPending?" pending":""}`}><l.icon strokeWidth={1.65}/><span>{l.label}</span></NavLink>)}</div>)}</nav>}
function Sidebar({account,initials,groups,onSelect}:{account:Account;initials:string;groups:ReturnType<typeof workspaceDestinations>;onSelect?:()=>void}){return <><div className="sidebar-brand-row"><Brand to="/app"/></div><Link prefetch="intent" to="/app/me" onClick={onSelect} className="workspace-context"><span className="workspace-avatar">{initials}</span><span><strong>{account.name}</strong><small>{account.roles.length?account.roles.join(" · "):"Participant"}</small></span><ChevronRight size={15}/></Link><NavItems groups={groups} onSelect={onSelect}/><div className="workspace-sidebar-footer"><NavLink prefetch="intent" to={settings.to} onClick={onSelect} className={({isActive,isPending})=>`workspace-link ${isActive?"active":""}${isPending?" pending":""}`}><Settings size={19}/>Account settings</NavLink><Link to="/" className="workspace-link" onClick={onSelect}><ArrowUpRight size={19}/>Hyfe website</Link><Form method="post" action="/auth/logout"><button className="workspace-link w-full" type="submit"><LogOut size={19}/>Sign out</button></Form></div></>}
export function WorkspaceFrame({account,children}:{account:Account|null;children:ReactNode}){
 const location=useLocation(), navigation=useNavigation(),navigate=useNavigate();const searchInput=useRef<HTMLInputElement>(null);const [open,setOpen]=useState(false),[searchOpen,setSearchOpen]=useState(false),[query,setQuery]=useState("");
 useEffect(()=>{setOpen(false);setSearchOpen(false)},[location.pathname]);
 useEffect(()=>{if(!account)return;const handle=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();setSearchOpen(v=>!v)}};window.addEventListener("keydown",handle);return()=>window.removeEventListener("keydown",handle)},[account]);
 if(!account)return <div className="hyfe-public hyfe-product-theme"><header className="hyfe-public-header"><Brand/><nav aria-label="Public navigation"><Link prefetch="intent" to="/events">Events</Link><Link to="/jobs">Opportunities</Link><Link prefetch="intent" to="/login" className="ButtonTrigger">Sign in</Link></nav></header>{children}</div>;
 const groups=workspaceDestinations(account.roles),links=[...groups.flatMap(g=>g.links),settings];
 const current=links.filter(l=>location.pathname===l.to||(!l.end&&location.pathname.startsWith(l.to+"/"))).sort((a,b)=>b.to.length-a.to.length)[0];
 const label=location.pathname.startsWith("/app/event/")?"Event workspace":current?.label??(location.pathname.startsWith("/events/")?"Event details":"Workspace");
 const initials=account.name.trim().split(/\s+/).map(x=>x[0]).slice(0,2).join("").toUpperCase()||"P";
 const matches=links.filter(l=>l.label.toLowerCase().includes(query.trim().toLowerCase()));
 return <div className="hyfe-workspace hyfe-product-theme">
  <aside className="workspace-sidebar" id="workspace-navigation"><Sidebar {...{account,initials,groups}}/></aside>
  <div className="workspace-content"><header className="workspace-top"><div className="workspace-crumb">
   <Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Trigger asChild><button type="button" className="mobile-nav-toggle" aria-label="Open navigation"><Menu size={22}/></button></Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="hyfe-dialog-overlay"/><Dialog.Content className="hyfe-product-theme hyfe-mobile-drawer"><Dialog.Title className="sr-only">Workspace navigation</Dialog.Title><Dialog.Description className="sr-only">Go to a section of your workspace.</Dialog.Description><Dialog.Close className="drawer-close" aria-label="Close navigation"><X size={22}/></Dialog.Close><Sidebar {...{account,initials,groups}} onSelect={()=>setOpen(false)}/></Dialog.Content></Dialog.Portal></Dialog.Root>
   <span>Workspace</span><ChevronRight size={14}/><strong>{label}</strong></div>
   <div className="workspace-top-actions"><Dialog.Root open={searchOpen} onOpenChange={v=>{setSearchOpen(v);if(!v)setQuery("")}}><Dialog.Trigger asChild><button type="button" className="workspace-command-trigger" aria-label="Find a workspace page"><Search size={17}/><span>Go to…</span><kbd>Ctrl K</kbd></button></Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="hyfe-dialog-overlay"/><Dialog.Content className="hyfe-product-theme hyfe-command" onOpenAutoFocus={e=>{e.preventDefault();searchInput.current?.focus()}}><Dialog.Title>Go to a page</Dialog.Title><Dialog.Description className="sr-only">Find an available destination in your workspace.</Dialog.Description><Dialog.Close className="drawer-close" aria-label="Close search"><X size={20}/></Dialog.Close><div className="command-field"><Search size={19}/><input ref={searchInput} onKeyDown={e=>{if(e.key==="Enter"&&matches.length===1){e.preventDefault();setSearchOpen(false);setQuery("");navigate(matches[0].to)}}} aria-label="Filter workspace pages" placeholder="Search pages…" value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="command-results">{matches.length?matches.map(l=><Link key={l.to} to={l.to} onClick={()=>{setSearchOpen(false);setQuery("")}}><l.icon size={19}/><span>{l.label}</span><ArrowRight size={15}/></Link>):<p>No matching pages. Try a different word.</p>}</div><small className="command-hint">Esc to close · Tab to navigate</small></Dialog.Content></Dialog.Portal></Dialog.Root><Link className="icon-action" to="/notifications" aria-label="Notifications"><Bell size={19}/></Link><Link className="workspace-avatar" to="/app/me" aria-label="Account settings">{initials}</Link></div>
   {navigation.state!=="idle"&&<div className="workspace-progress" role="status" aria-label="Loading page"/>}</header><div className="workspace-body" aria-busy={navigation.state!=="idle"}>{children}</div></div></div>;
}
export default function WorkspaceShell(){const {account}=useLoaderData<typeof loader>();return <WorkspaceFrame account={account}><Outlet/></WorkspaceFrame>}
