import "../styles-workspace-base.css";
import "../styles-workspace.css";
import "../styles-admin-lab.css";
import "../design-system/carbon.css";
import {useEffect,useRef,useState} from "react";
import {Link,redirect,RouterProvider,type LoaderFunctionArgs} from "react-router";
import {createRoot,type Root} from "react-dom/client";
import {ArrowLeft,FlaskConical,RotateCcw,Clock3,UsersRound,Building2,BriefcaseBusiness,Handshake} from "lucide-react";
import {requireAuth,hasRole} from "../server/auth";
import {accountFromProfile} from "../server/auth/workspace";
import {createLabState,advanceLabClock,personas,type LabState} from "../admin-lab/state";
import {modeInfo,workspaceModes,type WorkspaceMode} from "../domain/workspace-mode";
export const meta=()=>[{title:"Admin test workspace | Hyfe"},{name:"robots",content:"noindex,nofollow"}];
export const headers=()=>({"Cache-Control":"private, no-store"});
export async function loader({request}:LoaderFunctionArgs){
 const auth=await requireAuth(request);
 if(!hasRole(auth.profile,"operator")||!accountFromProfile(auth.profile).adultAttested)throw new Response("Not found",{status:404});
 return {authorized:true};
}
const icons={participant:UsersRound,organizer:Building2,recruiter:BriefcaseBusiness,sponsor:Handshake};
export default function AdminPreview(){
 const [mode,setMode]=useState<WorkspaceMode>("participant"),[generation,setGeneration]=useState(0),[ready,setReady]=useState(false),[failure,setFailure]=useState(false),[message,setMessage]=useState("");
 const state=useRef<LabState|null>(null),container=useRef<HTMLDivElement>(null),root=useRef<Root|null>(null),navigate=useRef<ReturnType<typeof import("../admin-lab/router").makeLabRouter>|null>(null),factory=useRef<typeof import("../admin-lab/router").makeLabRouter|null>(null);
 useEffect(()=>{
  let live=true;const node=container.current;if(!node)return;
  const r=createRoot(node);root.current=r;state.current=createLabState();
  // React Router's independent root intercepts its Links and Forms. Block
  // anything that would fall back to native navigation/download/submission.
  const guardClick=(e:MouseEvent)=>{const target=e.target instanceof Element?e.target.closest("a"):null;if(target&&(target.hasAttribute("download")||target.target==="_blank")){e.preventDefault();e.stopPropagation();setMessage("External links and downloads are disabled in the test workspace.");}};
  const guardFallback=(e:MouseEvent)=>{if(!e.defaultPrevented&&e.target instanceof Element&&e.target.closest("a[href]")){e.preventDefault();setMessage("This link is not available in the isolated workspace.");}};
  const guardForm=(e:Event)=>{if(!e.defaultPrevented){e.preventDefault();setMessage("A production form was blocked in the test workspace.");}};
  node.addEventListener("click",guardClick,true);node.addEventListener("click",guardFallback);node.addEventListener("submit",guardForm);
  import("../admin-lab/router").then(m=>{if(live){factory.current=m.makeLabRouter;setReady(true)}}).catch(()=>{if(live)setFailure(true)});
  return()=>{live=false;node.removeEventListener("click",guardClick,true);node.removeEventListener("click",guardFallback);node.removeEventListener("submit",guardForm);navigate.current?.dispose();root.current=null;queueMicrotask(()=>r.unmount())};
 },[]);
 useEffect(()=>{if(!ready||!factory.current||!state.current||!root.current)return;const router=factory.current(state.current,mode);const previous=navigate.current;navigate.current=router;root.current.render(<RouterProvider router={router}/>);previous?.dispose();return()=>{}},[ready,mode,generation]);
 const switchRole=(role:WorkspaceMode)=>{if(role===mode)return;setMode(role);setMessage("");window.scrollTo({top:0,behavior:"instant"})};
 const reset=()=>{state.current=createLabState();setGeneration(v=>v+1);setMessage("Synthetic workspace reset.")};
 const advance=()=>{if(state.current){advanceLabClock(state.current);navigate.current?.revalidate();setMessage("Synthetic clock advanced: published sample events have ended. You can review and publish outcomes as Organizer.")}};
 return <div className="hyfe-product-theme hyfe-carbon admin-lab">
  <header className="lab-toolbar"><div className="lab-identity"><span className="lab-mark"><FlaskConical size={21}/></span><div><strong>Admin test workspace</strong><small>Synthetic data · no live operations</small></div></div><div className="lab-switch" role="group" aria-label="Preview account">{workspaceModes.map(role=>{const Icon=icons[role];return <button key={role} type="button" aria-pressed={mode===role} onClick={()=>switchRole(role)}><Icon size={17}/><span>{modeInfo[role].label}</span></button>})}</div><div className="lab-actions"><button type="button" className="workspace-secondary" onClick={advance} title="End published sample events"><Clock3 size={16}/> Advance time</button><button type="button" className="workspace-secondary" onClick={reset}><RotateCcw size={16}/> Reset</button><Link className="workspace-secondary" to="/app/settings/approvals"><ArrowLeft size={16}/> Exit lab</Link></div></header>
  <div className="lab-boundary"><span aria-live="polite"><b>Viewing as {personas[mode].name}</b> · {modeInfo[mode].label}</span><span>{mode==="recruiter"||mode==="sponsor"?"Sample recruitment and sponsorship workflows. No live grants or relationships.":"Sample events and actions only. Changes survive role switches until reset or reload."}</span></div>
  {message&&<p className="lab-receipt" role="status">{message}</p>}
  {!ready&&!failure&&<section className="dashboard"><p role="status">Preparing the isolated workspace…</p></section>}{failure&&<section className="dashboard"><p role="alert">The preview could not load. Reload to try again.</p></section>}
  <div ref={container} className="lab-preview" aria-label="Isolated role experience" aria-busy={!ready&&!failure}/>
 </div>
}
