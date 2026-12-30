import {redirect,type ActionFunctionArgs,type LoaderFunctionArgs,type RouteObject} from "react-router";
import SponsorEvents from "../routes/stage-b-sponsor-events";
import SponsorEvent from "../routes/stage-b-sponsor-event";
import SponsorInterests from "../routes/stage-b-sponsor-interests";
import SponsorRoom from "../routes/stage-b-sponsor-room";
import SponsorOwner from "../routes/stage-b-sponsor-owner";
import SponsorReport from "../routes/stage-b-sponsor-report";
import {amount,currency,version,uuid,note,roomLink,type Entry,type Package,type Interest,type Room,type Status,type Total,type Report,type Deliverable,type Deliverables,queueFor,queueView,pageCursor,type PackageInterests} from "../domain/stage-b-sponsor";
import type {WorkspaceMode} from "../domain/workspace-mode";
import {labId,labNow,notice,personas,type LabEvent,type LabState} from "./state";

// Browser-only disposable state. Rebuilding the router on persona switch does
// not erase work; replacing LabState resets all sponsorship data as well.
type RecordInterest={interest:Interest;history:Room["history"];messages:Room["messages"];deliverables:Deliverable[]};
type LedgerEntry=Entry&{event_id:string};
type SponsorshipLab={packages:Package[];rooms:RecordInterest[];entries:LedgerEntry[];blocked:boolean;receipts:Map<string,{input:string;destination:string}>};
const labs=new WeakMap<LabState,SponsorshipLab>();
const initial=():SponsorshipLab=>({packages:[],rooms:[],entries:[],blocked:false,receipts:new Map()});
const str=(f:FormData,k:string)=>String(f.get(k)??"").trim();
const err=(message:string)=>Response.json({error:message},{status:400});
const missing=()=>new Response("Sponsorship unavailable in this preview.",{status:404});
const activeEvent=(e:LabEvent|undefined):e is LabEvent=>!!e?.published_at&&!e.cancelled_at&&Date.parse(e.ends_at)>Date.now();
const open=(s:Status)=>s==="pending"||s==="in_discussion";
export function sponsorshipLabPublicPackages(state:LabState,eventId:string){const e=state.events.find(e=>e.id===eventId);return activeEvent(e)?(labs.get(state)?.packages??[]).filter(p=>p.event_id===eventId&&p.active):[];}

export function sponsorshipLabCounts(state:LabState){return queueFor((labs.get(state)?.rooms??[]).map(r=>r.interest),"all",null).counts;}
const time=()=>labNow();
function sums(entries:LedgerEntry[]):Total[]{
 const currencies=new Map<string,Total>();
 for(const e of entries){let total=currencies.get(e.currency);if(!total){total={currency:e.currency,planned_minor:0,spent_minor:0,entry_count:0};currencies.set(e.currency,total);}
  if(e.kind==="planned")total.planned_minor+=e.amount_minor;else total.spent_minor+=e.amount_minor;total.entry_count++;}
 return [...currencies.values()].sort((a,b)=>a.currency.localeCompare(b.currency));
}
export function sponsorshipLabRoutes(state:LabState,mode:WorkspaceMode):RouteObject[]{
 const lab=labs.get(state)??initial();labs.set(state,lab);
 const owner=mode==="organizer",sponsor=mode==="sponsor";
 const event=(id:unknown)=>state.events.find(e=>e.id===id&&e.owner_id===personas.organizer.id);
 const ownEvent=(eventId:unknown)=>{const e=event(eventId);if(!owner||!e)throw missing();return e;};
 const sponsorEvent=(eventId:unknown)=>{const e=event(eventId);if(!sponsor||!activeEvent(e))throw missing();return e;};
 const project=(r:RecordInterest):Interest=>({...r.interest,event_title:event(r.interest.event_id)?.title??r.interest.event_title,event_cancelled:!!event(r.interest.event_id)?.cancelled_at,counterpart_name:owner?(state.professional.sponsor?.company_name??state.profiles.sponsor.display_name):state.profiles.organizer.display_name});
 const selectRoom=(id:unknown,eid?:string)=>{const r=lab.rooms.find(x=>x.interest.id===id&&(!eid||eid===x.interest.event_id));if(!r||(!owner&&!sponsor))throw missing();return r;};
 // Receipt keys are per persona; changed or reused payloads cannot replay.
 function replay(form:FormData,scope:string):Response|null{
  const k=str(form,"request_key");if(!uuid.safeParse(k).success)return err("Invalid request.");
  const old=lab.receipts.get(mode+":"+k);if(!old)return null;
  return old.input===JSON.stringify([scope,Object.fromEntries(form)])?redirect(old.destination):err("Request key already used.");
 }
 function remember(form:FormData,scope:string,destination:string){
  lab.receipts.set(mode+":"+str(form,"request_key"),{input:JSON.stringify([scope,Object.fromEntries(form)]),destination});return redirect(destination);
 }
 const packages=(id:string)=>lab.packages.filter(p=>p.event_id===id);
 const interests=(id?:string)=>lab.rooms.filter(r=>!id||r.interest.event_id===id).map(project);
 const queue=(request:Request,id?:string)=>{const search=new URL(request.url).searchParams;return queueFor(interests(id),queueView(search),pageCursor(search,"interest"));};
 const ledgerPage=(request:Request,entries:LedgerEntry[])=>{const cursor=pageCursor(new URL(request.url).searchParams,"ledger");return entries.filter(e=>!cursor||e.created_at<cursor.before||e.created_at===cursor.before&&e.id<cursor.beforeId).sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.id.localeCompare(a.id)).slice(0,26);};
 const roomLoader=({request,params}:LoaderFunctionArgs)=>{
  const locationOwner=new URL(request.url).pathname.startsWith("/organize/");if(locationOwner!==owner)throw missing();
  const r=selectRoom(params.interestId,params.eventId),i=project(r),e=event(i.event_id);
  const can_contact=!lab.blocked&&!e?.cancelled_at&&!!e?.published_at&&(open(i.status)||i.status==="accepted");
  const search=new URL(request.url).searchParams,before=search.get("before"),beforeId=search.get("before_id");
  const messages=r.messages.filter(m=>!before||m.created_at<before||m.created_at===before&&m.id<(beforeId??"")).sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.id.localeCompare(a.id));
  const room:Room={interest:i,direction:owner?"organizer":"sponsor",can_contact,can_decide:can_contact&&activeEvent(e)&&packages(i.event_id).some(p=>p.id===i.package_id&&p.active),history:[...r.history],messages:messages.slice(0,41)};
  const deliverables:Deliverables={can_manage:owner&&i.status==="accepted"&&can_contact,items:[...r.deliverables]};
  return {room,key:labId(),messageKey:labId(),deliverables,recentEntries:owner?lab.entries.filter(e=>e.interest_id===i.id).slice().reverse().slice(0,26):[],recentEntriesUnavailable:false,deliveryKey:labId(),spendKey:labId(),deliveryKeys:Object.fromEntries(r.deliverables.map(d=>[d.id,labId()]))};
 };
 const roomAction=async({request,params}:ActionFunctionArgs)=>{
  const locationOwner=new URL(request.url).pathname.startsWith("/organize/");if(locationOwner!==owner)throw missing();
  const r=selectRoom(params.interestId,params.eventId),i=r.interest,e=event(i.event_id),f=await request.formData(),intent=str(f,"intent"),destination=roomLink(i.id,owner?i.event_id:undefined);
  if(intent==="block"){lab.blocked=true;return redirect(destination);}
  const old=replay(f,i.id);if(old)return old;
  const canContact=!lab.blocked&&!e?.cancelled_at&&!!e?.published_at&&(open(i.status)||i.status==="accepted");
  if(intent==="room_spend"){
   const a=amount.safeParse(str(f,"amount")),c=currency.safeParse(str(f,"currency")),kind=str(f,"kind"),description=str(f,"description");
   if(!owner||i.status!=="accepted"||!canContact||!a.success||a.data<=0||!c.success||c.data!==i.package_snapshot.currency||!["planned","spent"].includes(kind)||!description||description.length>500)return err("Invalid relationship amount.");
   lab.entries.push({id:labId(),event_id:i.event_id,interest_id:i.id,kind:kind as Entry["kind"],amount_minor:a.data,currency:c.data,description,created_at:time()});
   return remember(f,i.id,destination);
  }else if(intent==="deliverable_create"){
   const title=str(f,"delivery_title"),description=str(f,"delivery_description"),due=str(f,"delivery_due"),now=time();
   if(!owner||i.status!=="accepted"||!canContact||!title||title.length>120||!description||description.length>500||(due&&!/^\d{4}-\d{2}-\d{2}$/.test(due))||r.deliverables.length>=100)return err("Invalid or unavailable deliverable.");
   r.deliverables.push({id:labId(),title,description,due_on:due||null,status:"planned",version:1,created_at:now,updated_at:now,history:[{version:1,status:"planned",note:"Organizer recorded a planned deliverable",recorded_at:now}]});
   return remember(f,i.id,destination);
  }else if(intent==="deliverable_transition"){
   const d=r.deliverables.find(d=>d.id===str(f,"deliverable_id")),status=str(f,"delivery_status"),note=str(f,"delivery_note");
   if(!owner||i.status!=="accepted"||!canContact||!d||d.status!=="planned"||d.version!==Number(str(f,"version"))||!note||note.length>500||!(status==="reported_delivered"||status==="cancelled"))return err("Deliverable changed or unavailable.");
   d.status=status;d.version++;d.updated_at=time();d.history.push({version:d.version,status,note,recorded_at:d.updated_at});
   return remember(f,i.id,destination);
  }else if(intent==="message"){
   const body=str(f,"body");if(!canContact||!body||body.length>2000)return err("New messages unavailable.");
   r.messages.push({id:labId(),body,created_at:time(),sender:owner?"organizer":"sponsor"});
  }else if(intent==="decide"){
   const v=version.safeParse(str(f,"version")),status=str(f,"status") as Status,reason=str(f,"reason");
   if(!v.success||v.data!==i.version)return err("Interest changed; reload.");
   if(!open(i.status)||i.status===status||reason.length>500||!(owner?["in_discussion","accepted","declined"]:["withdrawn"]).includes(status))return err("Invalid sponsorship decision.");
   if(["in_discussion","accepted"].includes(status)&&(!canContact||!activeEvent(e)||!packages(i.event_id).some(p=>p.id===i.package_id&&p.active)))return err("Interest no longer available.");
   const previous=i.status;i.status=status;i.version++;i.updated_at=time();
   r.history.push({version:i.version,from_status:previous,to_status:status,reason,recorded_at:time(),actor:owner?"organizer":"sponsor"});
  }else return err("Invalid action.");
  notice(state,owner?"sponsor":"organizer","sponsor_interest","sponsorship_interest",i.id);
  return remember(f,i.id,destination);
 };
 return [
  {path:"sponsor/events",Component:SponsorEvents,loader:({request})=>{
   if(!sponsor)throw missing();const search=new URL(request.url).searchParams,q=(search.get("q")??"").slice(0,100),after=search.get("after");
   return {q,unavailable:false,items:state.events.filter(e=>activeEvent(e)&&(!q||(`${e.title} ${e.city}`).toLowerCase().includes(q.toLowerCase()))&&(!after||e.id>after)&&packages(e.id).some(p=>p.active)).sort((a,b)=>a.id.localeCompare(b.id)).slice(0,26).map(e=>({...e,package_count:packages(e.id).filter(p=>p.active).length}))};
  }},
  {path:"sponsor/events/:eventId",Component:SponsorEvent,loader:({params})=>{
   const e=sponsorEvent(params.eventId),visible=packages(e.id).filter(p=>p.active);
   const existing:PackageInterests=Object.fromEntries(lab.rooms.filter(r=>r.interest.event_id===e.id&&(open(r.interest.status)||r.interest.status==="accepted")).map(r=>[r.interest.package_id,{interest_id:r.interest.id,status:r.interest.status}]));
   return {event:{...e,packages:visible},existing,keys:Object.fromEntries(visible.map(p=>[p.id,labId()]))};
  },action:async({request,params})=>{
   const e=sponsorEvent(params.eventId),f=await request.formData(),p=packages(e.id).find(p=>p.id===str(f,"package_id")),v=version.safeParse(str(f,"version")),n=note.safeParse(str(f,"note"));
   const old=replay(f,e.id);if(old)return old;
   if(lab.blocked||!p?.active||!v.success||v.data!==p.version||!n.success)return err("Package or interest unavailable.");
   if(lab.rooms.some(r=>r.interest.package_id===p.id&&(open(r.interest.status)||r.interest.status==="accepted")))return err("Active interest already exists.");
   const id=labId(),now=time(),interest:Interest={id,event_id:e.id,event_title:e.title,event_slug:e.slug,event_cancelled:false,package_id:p.id,package_snapshot:{...p},counterpart_name:state.profiles.organizer.display_name,status:"pending",version:1,created_at:now,updated_at:now};
   lab.rooms.push({interest,deliverables:[],history:[{version:1,from_status:null,to_status:"pending",reason:"Interest expressed",recorded_at:now,actor:"sponsor"}],messages:[{id:labId(),body:n.data,created_at:now,sender:"sponsor"}]});
   notice(state,"organizer","sponsor_interest","sponsorship_interest",id);return remember(f,e.id,roomLink(id));
  }},
  {path:"sponsor/interests",Component:SponsorInterests,loader:({request})=>{if(!sponsor)throw missing();return {queue:queue(request)}}},
  {path:"sponsor/interests/:interestId",Component:SponsorRoom,loader:roomLoader,action:roomAction},
  {path:"organize/events/:eventId/sponsorship/:interestId",Component:SponsorRoom,loader:roomLoader,action:roomAction},
  {path:"organize/sponsorship/:interestId",Component:SponsorRoom,loader:roomLoader,action:roomAction},
  {path:"organize/events/:eventId/sponsorship",Component:SponsorOwner,loader:({request,params})=>{
   const e=ownEvent(params.eventId),entries=lab.entries.filter(x=>x.event_id===e.id);
   return {section:new URL(request.url).searchParams.get("section")??(packages(e.id).length?"interests":"packages"),view:{event:e,enabled:true,packages:packages(e.id),interests:interests(e.id).slice(0,26),totals:sums(entries),entries:[...entries].reverse().slice(0,100)},queue:queue(request,e.id),ledgerEntries:ledgerPage(request,entries),ledgerUnavailable:false,createKey:labId(),spendKey:labId(),now:Date.now()};
  },action:async({request,params})=>{
   const e=ownEvent(params.eventId),f=await request.formData(),intent=str(f,"intent"),destination=`/organize/events/${e.id}/sponsorship?section=${intent==="spend"?"amounts":"packages"}`;
   if(intent==="archive"){
    const p=packages(e.id).find(p=>p.id===str(f,"package_id"));if(!p||p.version!==Number(str(f,"version")))return err("Package changed; reload.");
    if(p.active){p.active=false;p.version++;}return redirect(destination);
   }
   const old=replay(f,e.id);if(old)return old;
   const a=amount.safeParse(str(f,"amount")),c=currency.safeParse(str(f,"currency")),description=str(f,"description");
   if(!a.success||!c.success||!description)return err("Check the amount, currency and description.");
   if(intent==="create"){
    const name=str(f,"name");if(e.cancelled_at||Date.parse(e.ends_at)<=Date.now()||!name||name.length>120||description.length>2000||packages(e.id).length>=100)return err("Invalid or closed sponsorship package.");
    lab.packages.push({id:labId(),event_id:e.id,name,description,currency:c.data,indicative_amount_minor:a.data,active:true,version:1});
   }else if(intent==="spend"){
    const iid=str(f,"interest_id"),r=lab.rooms.find(r=>r.interest.id===iid&&r.interest.event_id===e.id),kind=str(f,"kind");
    if(!["planned","spent"].includes(kind)||a.data===0||description.length>500||(iid&&(lab.blocked||!r||r.interest.status!=="accepted"||r.interest.package_snapshot.currency!==c.data)))return err("Entry requires an accepted interest in matching currency.");
    lab.entries.push({id:labId(),event_id:e.id,interest_id:iid||null,kind:kind as Entry["kind"],amount_minor:a.data,currency:c.data,description,created_at:time()});
   }else return err("Invalid action.");
   return remember(f,e.id,destination);
  }},
  {path:"sponsor/reports/:interestId",Component:SponsorReport,loader:({params,request})=>{
   if(!sponsor)throw missing();const r=selectRoom(params.interestId),i=project(r),e=event(i.event_id),entries=lab.entries.filter(x=>x.event_id===i.event_id&&x.interest_id===i.id);
   let o:Report["published_outcome"]=null;
   if(e?.published_at&&!e.cancelled_at){const j=state.judging[e.id]?.publications[0],s=state.snapshots[e.id];if(e.judging_enabled&&j)o={kind:"judged",version:j.publication_version,published_at:j.published_at,registrations:j.payload.registrations,teams:j.payload.teams,submitted_projects:j.payload.submitted_projects};else if(!e.judging_enabled&&s)o={kind:"unjudged",version:s.event_version,published_at:s.published_at,registrations:s.registrations,teams:s.teams,submitted_projects:s.submitted_projects};}
   const report:Report={interest:i,published_outcome:o,totals:sums(entries),entries:ledgerPage(request,entries)};return {...report,ledgerUnavailable:false,deliverables:{can_manage:false,items:[...r.deliverables]}};
  }},
 ];
}
