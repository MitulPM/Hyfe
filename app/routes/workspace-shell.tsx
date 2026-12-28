import { Form, Link, NavLink, Outlet, redirect, useLoaderData, useLocation } from "react-router";
import { useEffect, useState } from "react";
import { LayoutDashboard, CalendarDays, UsersRound, Mail, Code2, Bell, MessageSquare, UserRound, BriefcaseBusiness, Handshake, ClipboardCheck, LogOut, Menu, X, ChevronRight, Compass, Settings, ArrowUpRight, Building2 } from "lucide-react";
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
const baseLinks=[{to:"/app",label:"Overview",icon:LayoutDashboard,end:true},{to:"/events",label:"Explore events",icon:Compass,end:true},{to:"/app/events",label:"My events",icon:CalendarDays},{to:"/teams",label:"Teams",icon:UsersRound},{to:"/app/submissions",label:"Projects",icon:Code2},{to:"/invites",label:"Invitations",icon:Mail},{to:"/conversations",label:"Messages",icon:MessageSquare}];
export default function WorkspaceShell(){
 const {account}=useLoaderData<typeof loader>();const location=useLocation();const [open,setOpen]=useState(false);
 useEffect(()=>setOpen(false),[location.pathname]);useEffect(()=>{if(!open)return;const handler=(e:KeyboardEvent)=>{if(e.key==="Escape")setOpen(false)};window.addEventListener("keydown",handler);return()=>window.removeEventListener("keydown",handler)},[open]);
 if(!account)return <div className="hyfe-public"><header className="hyfe-public-header"><Brand/><nav aria-label="Public navigation"><Link to="/events">Events</Link><Link to="/jobs">Opportunities</Link><Link to="/login" className="ButtonTrigger">Sign in</Link></nav></header><Outlet/></div>;
 const extra=[{to:"/app/judging",label:"Judging",icon:ClipboardCheck}];
 extra.push({to:"/app/organize",label:"Organize events",icon:Building2});
 if(account.roles.includes("recruiter"))extra.push({to:"/recruiter/profile",label:"Recruiting",icon:BriefcaseBusiness},{to:"/recruiter/interviews",label:"Interviews",icon:CalendarDays},{to:"/recruiter/jobs",label:"Job postings",icon:BriefcaseBusiness});
 if(account.roles.includes("sponsor"))extra.push({to:"/sponsor/profile",label:"Sponsorship",icon:Handshake},{to:"/sponsor/booths",label:"My booths",icon:Building2},{to:"/sponsor/leads",label:"Leads",icon:UsersRound});
 const links=[...baseLinks,...extra,{to:"/notifications",label:"Notifications",icon:Bell},{to:"/app/me",label:"Account settings",icon:Settings}];
 const current=links.filter(l=>location.pathname===l.to||location.pathname.startsWith(l.to+"/")).sort((a,b)=>b.to.length-a.to.length)[0];
 const label=location.pathname.startsWith("/app/event/")?"Event workspace":current?.label??"Workspace";
 const initials=account.name.trim().split(/\s+/).map(x=>x[0]).slice(0,2).join("").toUpperCase()||"P";
 return <div className="hyfe-workspace"><aside className={`workspace-sidebar ${open?"is-open":""}`} id="workspace-navigation"><div className="sidebar-brand-row"><Brand to="/app"/><button type="button" className="sidebar-close" aria-label="Close navigation" onClick={()=>setOpen(false)}><X size={21}/></button></div><div className="workspace-context"><div className="workspace-avatar">{initials}</div><div><strong>{account.name}</strong><small>{account.roles.length?account.roles.join(" · "):"Participant"}</small></div></div><nav aria-label="Workspace navigation"><p className="nav-group-title">Workspace</p>{baseLinks.map(l=><NavLink key={l.to} to={l.to} end={l.end} className={({isActive})=>`workspace-link ${isActive?"active":""}`}><l.icon strokeWidth={1.8}/>{l.label}</NavLink>)}<p className="nav-group-title">Event roles</p>{extra.map(l=><NavLink key={l.to} to={l.to} className={({isActive})=>`workspace-link ${isActive?"active":""}`}><l.icon strokeWidth={1.8}/>{l.label}</NavLink>)}</nav><div className="workspace-sidebar-footer"><NavLink to="/app/me" className={({isActive})=>`workspace-link ${isActive?"active":""}`}><Settings size={19}/>Account settings</NavLink><Form method="post" action="/auth/logout"><button className="workspace-link w-full" type="submit"><LogOut size={19}/>Sign out</button></Form></div></aside><div className="workspace-content"><header className="workspace-top"><div className="workspace-crumb"><button type="button" className="mobile-nav-toggle" aria-label={open?"Close navigation":"Open navigation"} aria-expanded={open} aria-controls="workspace-navigation" onClick={()=>setOpen(!open)}>{open?<X size={21}/>:<Menu size={21}/>}</button><span>Workspace</span><ChevronRight size={15}/><strong>{label}</strong></div><div className="workspace-top-actions"><Link className="icon-action" to="/notifications" aria-label="Notifications"><Bell size={19}/></Link><Link className="workspace-avatar" to="/app/me" aria-label="Account settings">{initials}</Link></div></header><div className="workspace-body"><Outlet/></div></div></div>;
}
