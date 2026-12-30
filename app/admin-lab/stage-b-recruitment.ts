/** Isolated synthetic adapter. It never imports or calls production loaders,
 * actions or Supabase; route components render against local memory fixtures. */
import {redirect,type ActionFunctionArgs,type LoaderFunctionArgs,type RouteObject} from "react-router";
import {type WorkspaceMode} from "../domain/workspace-mode";
import {type Talent,type Interview,safeQuery,parseInterviewQueue,interviewViews,interviewViewIncludes,type InterviewCounts} from "../domain/stage-b-recruitment";
import {eventLocalToInstant} from "../domain/event-time";
import TalentDirectory from "../routes/stage-b-talent";
import CandidateProfile from "../routes/stage-b-candidate";
import RecruitPipeline from "../routes/stage-b-recruit-pipeline";
import ParticipantInterviews from "../routes/stage-b-participant-interviews";
import MyTalentEvidence from "../routes/stage-b-talent-evidence";
import ReviewTalentEvidence from "../routes/stage-b-talent-evidence-review";
import {type LabState,type LabEvent,type LabTeam,type Project,personas,labId,labNow,notice} from "./state";

type Proposal=Omit<Interview,"counterpart"|"candidate_id"|"can_accept"|"can_complete">&{key:string;recruiterLabel:string};
type ReviewedEvidence={id:string;event_id:string;event_title:string;submission_id:string;submission_version:number;public_label:string;state:"pending"|"published"|"declined"|"withdrawn";version:number;published_at:string|null;reason:string|null;key:string};
type RecruitmentState={unjudgedEventId:string|null;evidence:ReviewedEvidence[];skills:string[];saved:boolean;blocked:boolean;proposals:Proposal[];sampleEventId:string|null};
const recruitment=new WeakMap<LabState,RecruitmentState>();
const candidateId=personas.participant.id;
const text=(f:FormData,k:string)=>String(f.get(k)??"").trim();
const error=(message:string)=>({error:message});
const at=(h:number)=>new Date(Date.now()+h*3600000).toISOString();
function get(state:LabState){
 let s=recruitment.get(state);
 if(!s){s={unjudgedEventId:null,evidence:[],skills:["TypeScript","Prototype design"],saved:false,blocked:false,proposals:[],sampleEventId:null};recruitment.set(state,s);}
 return s;
}
export function recruitmentLabCounts(state:LabState){const now=Date.now(),s=get(state);return Object.fromEntries(interviewViews.map(v=>[v,s.proposals.filter(p=>interviewViewIncludes(p,v,false,now)).length])) as InterviewCounts;}
/** A separate explicitly fictional, already-published project. The existing
 * Civic Design judging fixture stays untouched (Alex is its invited judge). */
function sampleProof(state:LabState,s:RecruitmentState){
 if(s.sampleEventId)return;
 const source=state.events.find(e=>e.judging_enabled)??state.events[0];
 if(!source)return;
 const event:LabEvent={...source,id:labId(),slug:"lab-talent-proof",title:"Open Impact Showcase (sample)",summary:"Fictional published recruitment evidence.",description:"Synthetic completed event created for the isolated recruiter preview.",published_at:at(-72),cancelled_at:null,registration_opens_at:at(-144),registration_closes_at:at(-97),starts_at:at(-96),submission_deadline:at(-49),ends_at:at(-48),created_at:at(-144),updated_at:at(-47),judging_enabled:true};
 const team:LabTeam={id:labId(),event_id:event.id,name:"Sample Impact team",created_by:candidateId,archived_at:null,created_at:at(-95),team_members:[{id:labId(),user_id:candidateId,joined_at:at(-95),left_at:null,profiles:{display_name:state.profiles.participant.display_name,identity_kind:"student"}}],team_tasks:[]};
 const project:Project={id:labId(),event_id:event.id,team_id:team.id,title:"Community Access Map (sample)",description:"Fictional prototype for recruitment preview.",repo_url:"https://example.test/sample-proof",demo_url:"",status:"submitted",version:2,submitted_at:at(-50),created_at:at(-90),updated_at:at(-50)};
 state.events.push(event);state.teams.push(team);state.projects.push(project);state.registrations.push({id:labId(),event_id:event.id,user_id:candidateId,status:"registered",registered_at:at(-120),cancelled_at:null});
 const criteria=[{title:"Impact",weight_bps:10000}];state.judging[event.id]={rubric:{version:1,criteria},assignment:null,projects:[{id:project.id,title:project.title,description:project.description,repo_url:project.repo_url,demo_url:"",version:project.version,assessed:1,my_scores:[85]}],publications:[{id:labId(),publication_version:1,published_at:at(-47),rubric_snapshot:criteria,source_hash:"synthetic-recruitment-preview",correction_reason:null,payload:{methodology:"weighted-complete-assessment-mean-v1",registrations:1,teams:1,submitted_projects:1,judge_assessment_count:1,placements:[{project:project.title,rank:1,score:85,judge_count:1}]}}]};
 s.sampleEventId=event.id;
}
/** Explicit fictional unjudged sample; created only on entry to the evidence
 * preview so existing judged and ordinary event fixtures stay independent. */
function unjudgedProof(state:LabState,s:RecruitmentState){
 if(s.unjudgedEventId)return;
 const source=state.events[0];if(!source)return;
 const e:LabEvent={...source,id:labId(),slug:"lab-unjudged-evidence",title:"Community Tools Weekend (sample)",summary:"Synthetic completed unjudged event",description:"Fictional source for project evidence review.",published_at:at(-100),registration_opens_at:at(-120),registration_closes_at:at(-97),starts_at:at(-96),submission_deadline:at(-49),ends_at:at(-48),created_at:at(-120),updated_at:at(-47),owner_id:personas.organizer.id,judging_enabled:false,cancelled_at:null};
 const team:LabTeam={id:labId(),event_id:e.id,name:"Sample project team",created_by:candidateId,archived_at:null,created_at:at(-95),team_members:[{id:labId(),user_id:candidateId,joined_at:at(-95),left_at:null,profiles:{display_name:state.profiles.participant.display_name,identity_kind:"student"}}],team_tasks:[]};
 const project:Project={id:labId(),event_id:e.id,team_id:team.id,title:"Private workshop prototype (sample)",description:"Fictional private raw submission, never shown in recruiter projection.",repo_url:"https://example.test/private-workshop",demo_url:"",status:"submitted",version:2,submitted_at:at(-50),created_at:at(-95),updated_at:at(-50)};
 state.events.push(e);state.teams.push(team);state.projects.push(project);state.registrations.push({id:labId(),event_id:e.id,user_id:candidateId,status:"registered",registered_at:at(-110),cancelled_at:null});state.snapshots[e.id]={event_version:e.version,published_at:at(-47),registrations:1,teams:1,submitted_projects:1,judging_enabled:false};s.unjudgedEventId=e.id;
}
function eligibleSources(state:LabState,s:RecruitmentState){
 return state.projects.filter(p=>p.status==="submitted"&&p.submitted_at&&state.teams.some(t=>t.id===p.team_id&&t.team_members.some(m=>m.user_id===candidateId&&Date.parse(m.joined_at)<=Date.parse(p.submitted_at!)))&&state.registrations.some(r=>r.user_id===candidateId&&r.event_id===p.event_id&&Date.parse(r.registered_at)<=Date.parse(p.submitted_at!)&&(!r.cancelled_at||Date.parse(r.cancelled_at)>Date.parse(p.submitted_at!)))).flatMap(p=>{
 const e=state.events.find(e=>e.id===p.event_id),o=state.snapshots[p.event_id];return e&&e.published_at&&!e.cancelled_at&&!e.judging_enabled&&o&&o.event_version===e.version&&Date.parse(p.submitted_at!)<=Date.parse(o.published_at)?[{event_id:e.id,event_title:e.title,event_slug:e.slug,submission_id:p.id,submission_version:p.version,private_title:p.title,outcome_id:e.id,outcome_published_at:o.published_at}]:[];
 });
}
function currentEvidence(state:LabState,s:RecruitmentState,r:ReviewedEvidence){return eligibleSources(state,s).some(x=>x.submission_id===r.submission_id&&x.submission_version===r.submission_version&&x.event_id===r.event_id);}
function talent(state:LabState,s:RecruitmentState):Talent|null{
 const profile=state.profiles.participant;if(!profile.talent_visible||s.blocked)return null;
 sampleProof(state,s);
 const projects:Talent["projects"]=[];
 for(const e of state.events){if(!e.published_at||e.cancelled_at)continue;const pub=state.judging[e.id]?.publications[0];if(!pub)continue;
  for(const p of state.projects.filter(p=>p.event_id===e.id&&p.status==="submitted"&&!!p.submitted_at&&state.teams.some(t=>t.id===p.team_id&&t.team_members.some(m=>m.user_id===candidateId&&Date.parse(m.joined_at)<=Date.parse(p.submitted_at!))))){
   if(!state.registrations.some(r=>r.user_id===candidateId&&r.event_id===e.id&&Date.parse(r.registered_at)<=Date.parse(p.submitted_at!)&&(!r.cancelled_at||Date.parse(r.cancelled_at)>Date.parse(p.submitted_at!))))continue;
   if(pub.payload.placements.some(x=>x.project===p.title))projects.push({event_id:e.id,event_title:e.title,event_slug:e.slug,project_title:p.title,published_at:pub.published_at});
  }
 }
 for(const r of s.evidence.filter(r=>r.state==="published"&&r.published_at&&currentEvidence(state,s,r))){const e=state.events.find(e=>e.id===r.event_id)!;projects.push({event_id:e.id,event_title:e.title,event_slug:e.slug,project_title:r.public_label,published_at:r.published_at!});}
 if(!projects.length)return null;
 return {id:candidateId,display_name:profile.display_name,headline:profile.headline,skills:s.skills,shortlisted:s.saved,contact_allowed:profile.recruiter_contact_consent,projects};
}
export function recruitmentLabRoutes(state:LabState,mode:WorkspaceMode):RouteObject[]{
 const s=get(state),recruiter=mode==="recruiter",participant=mode==="participant";
 const organizer=mode==="organizer";
 const notAllowed=()=>error("This operation is not available in this isolated role.");
 const directory=({request}:LoaderFunctionArgs)=>{
  const params=new URL(request.url).searchParams,query=safeQuery(params.get("q")),saved=params.get("saved")==="1",event=params.get("event");
  const t=recruiter?talent(state,s):null;const row=t?{...t,projects:t.projects.filter(p=>!event||p.event_id===event)}:null;
  const matches=!!row&&row.projects.length>0&&(!saved||s.saved)&&(!query||[row.display_name,row.headline,...row.skills,...row.projects.flatMap(p=>[p.event_title,p.project_title])].join(" ").toLowerCase().includes(query.toLowerCase()));
  return {enabled:recruiter,items:matches?[row]:[],next_after:null,error:null,query,saved,event};
 };
 const candidateLoader=({params}:LoaderFunctionArgs)=>{
  const t=recruiter&&params.candidateId===candidateId?talent(state,s):null;
  return {enabled:recruiter,items:t?[t]:[],next_after:null,error:null,key:labId(),candidate:params.candidateId??""};
 };
 const candidateAction=async({request,params}:ActionFunctionArgs)=>{
  if(!recruiter||params.candidateId!==candidateId)return notAllowed();
  const f=await request.formData(),op=text(f,"intent"),t=talent(state,s);
  if(op==="remove"){s.saved=false;return {error:null};}
  if(!t)return error("Candidate unavailable.");
  if(op==="save"){s.saved=true;return {error:null};}
  if(op!=="propose"||!t.contact_allowed)return error("Candidate has not opted in to contact.");
  const zone=text(f,"timezone"),start=eventLocalToInstant(text(f,"start"),zone),end=eventLocalToInstant(text(f,"end"),zone),message=text(f,"message"),key=text(f,"key");
  if(!start.ok)return error(start.error);if(!end.ok)return error(end.error);
  if(!key||message.length>500||Date.parse(end.iso)<=Date.parse(start.iso)||Date.parse(end.iso)-Date.parse(start.iso)>86400000)return error("Enter a valid interview interval and context.");
  const prev=s.proposals.find(p=>p.key===key);if(prev){if(prev.proposed_start!==start.iso||prev.proposed_end!==end.iso||prev.timezone!==zone||prev.message!==message)return error("Request key used for different details.");return redirect("/recruit/pipeline?focus="+prev.id);}
  if(Date.parse(start.iso)<=Date.now())return error("Choose a future interview start.");
  if(s.proposals.some(p=>p.status==="proposed"||p.status==="scheduled"))return error("An active interview request already exists.");
  const id=labId(),now=labNow();s.proposals.push({id,key,version:1,status:"proposed",proposed_start:start.iso,proposed_end:end.iso,timezone:zone,message,created_at:now,recruiterLabel:state.professional.recruiter?.company_name??"Sample recruiter",outcome:null,history:[{version:1,from_status:null,to_status:"proposed",changed_at:now,action:"propose",reason:""}]});
  notice(state,"participant","interview_requested","interview_request",id);
  return redirect("/recruit/pipeline?focus="+id);
 };
 const interviews=({request}:LoaderFunctionArgs)=>{
  const filters=parseInterviewQueue(new URL(request.url).searchParams),focus=filters.focus,t=talent(state,s),now=Date.now();
  const items:Interview[]=(recruiter||participant?s.proposals.filter(p=>focus?p.id===focus:interviewViewIncludes(p,filters.view,participant,now)).sort((a,b)=>filters.view==="upcoming"?Date.parse(a.proposed_start)-Date.parse(b.proposed_start):Date.parse(b.proposed_start)-Date.parse(a.proposed_start)):[]).map(({key,recruiterLabel,...p})=>({...p,counterpart:recruiter?t?.display_name??"Participant (profile unavailable)":recruiterLabel,candidate_id:recruiter&&t?candidateId:null,expired:p.status==="proposed"&&Date.parse(p.proposed_start)<=now,can_accept:participant&&p.status==="proposed"&&!!t?.contact_allowed&&Date.parse(p.proposed_start)>Date.now(),can_complete:recruiter&&p.status==="scheduled"&&!s.blocked&&Date.parse(p.proposed_end)<=Date.now(),outcome:recruiter?p.outcome:null,history:p.history.map(h=>({...h,reason:!recruiter&&h.action==="complete"?null:h.reason}))}));
  const counts=Object.fromEntries(interviewViews.map(v=>[v,s.proposals.filter(p=>interviewViewIncludes(p,v,participant,now)).length])) as InterviewCounts;
  return {enabled:recruiter||participant,items,counts,view:filters.view,next_after:null,error:null,focused:!!focus,skills:[...s.skills]};
 };
 const interviewAction=async({request}:ActionFunctionArgs)=>{
  if(!recruiter&&!participant)return notAllowed();
  const f=await request.formData(),op=text(f,"intent");
  if(op==="skills"&&participant){const labels=text(f,"skills").split(",").map(v=>v.trim()).filter(Boolean);if(labels.length>12||labels.some(v=>v.length>32))return error("Enter up to 12 skills, each at most 32 characters.");s.skills=[...new Set(labels)].sort();return {error:null,success:"Sample skills saved."};}
  const p=s.proposals.find(p=>p.id===text(f,"id"));if(!p)return notAllowed();
  if(op==="block"){s.blocked=true;return {error:null,success:"Sample account blocked. No production account changed."};}
  const v=Number(text(f,"version")),reason=text(f,"reason");if(p.version!==v)return error("Interview changed. Reload.");
  if(reason.length>500)return error("Keep the note under 500 characters.");
  const before=p.status;let next:Interview["status"]|null=null;
  if(op==="accept"&&participant&&before==="proposed"&&talent(state,s)?.contact_allowed&&Date.parse(p.proposed_start)>Date.now())next="scheduled";
  else if(op==="decline"&&participant&&before==="proposed")next="declined";
  else if(op==="cancel"&&["proposed","scheduled"].includes(before)&&reason)next="cancelled";
  else if(op==="complete"&&recruiter&&before==="scheduled"&&Date.parse(p.proposed_end)<=Date.now()&&reason&&!s.blocked){next="completed";p.outcome=reason;}
  if(!next)return error("Decision unavailable or missing required reason.");
  p.status=next;p.version++;p.history.push({version:p.version,from_status:before,to_status:next,changed_at:labNow(),action:op,reason:op==="complete"?null:reason});
  notice(state,recruiter?"participant":"recruiter","interview_response","interview_request",p.id);
  return {error:null,success:"Sample interview updated."};
 };
 const evidenceLoader=({request}:LoaderFunctionArgs)=>{unjudgedProof(state,s);const eligible=eligibleSources(state,s),focus=new URL(request.url).searchParams.get("focus");return{enabled:participant,focus,focusMissing:!!focus&&!s.evidence.some(r=>r.id===focus),records:s.evidence.filter(r=>!focus||r.id===focus).map(r=>({...r,current:currentEvidence(state,s,r)})),eligible,error:false,keys:Object.fromEntries(eligible.map(p=>[p.submission_id,labId()]))};};
 const evidenceAction=async({request}:ActionFunctionArgs)=>{
  if(!participant)return notAllowed();const f=await request.formData(),intent=text(f,"intent");
  if(intent==="withdraw"){const r=s.evidence.find(r=>r.id===text(f,"evidence"));if(!r||r.version!==Number(text(f,"version"))||!["pending","published"].includes(r.state))return error("Evidence request changed.");r.state="withdrawn";r.version++;return {error:null,success:"Sample evidence withdrawn."};}
  const source=eligibleSources(state,s).find(p=>p.submission_id===text(f,"submission")&&p.submission_version===Number(text(f,"submission_version"))&&p.outcome_id===text(f,"outcome"));const label=text(f,"label"),key=text(f,"key");
  if(intent!=="request"||!source||!key||!label||label.length>120||/[\n\r@]|https?:\/\/|www\./i.test(label)||text(f,"confirm")!=="yes")return error("Check the public-safe sample label and confirm.");
  const prior=s.evidence.find(r=>r.key===key);if(prior)return prior.public_label===label&&prior.submission_id===source.submission_id?{error:null,success:"Sample evidence already requested."}:error("Request key used for different evidence.");
  if(s.evidence.some(r=>r.submission_id===source.submission_id&&["pending","published"].includes(r.state)))return error("Withdraw the existing request first.");
  const evidenceId=labId();s.evidence.push({id:evidenceId,key,event_id:source.event_id,event_title:source.event_title,submission_id:source.submission_id,submission_version:source.submission_version,public_label:label,state:"pending",version:1,published_at:null,reason:null});notice(state,"organizer","talent_evidence_requested","talent_evidence_review",source.event_id);return {error:null,success:"Sample evidence sent to organizer for review."};
 };
 const reviewLoader=({params,request}:LoaderFunctionArgs)=>{const pending=new URL(request.url).searchParams.get("view")==="pending";return {event:params.eventId??"",pending,enabled:organizer,items:s.evidence.filter(r=>r.event_id===params.eventId&&(!pending||r.state==="pending")).map(r=>({...r,candidate_name:state.profiles.participant.display_name,current:currentEvidence(state,s,r)})),next_after:null,error:!state.events.some(e=>e.id===params.eventId&&e.owner_id===personas.organizer.id)};};
 const reviewAction=async({request,params}:ActionFunctionArgs)=>{
  if(!organizer)return notAllowed();const f=await request.formData(),r=s.evidence.find(r=>r.id===text(f,"evidence")&&r.event_id===params.eventId),intent=text(f,"intent"),reason=text(f,"reason");if(!r||r.version!==Number(text(f,"version"))||r.state!=="pending"||!reason||reason.length>500||text(f,"confirm")!=="yes"||!["publish","decline"].includes(intent))return error("Review unavailable or incomplete.");
  if(intent==="publish"&&!currentEvidence(state,s,r))return error("Source changed.");r.state=intent==="publish"?"published":"declined";r.version++;r.reason=reason;r.published_at=intent==="publish"?labNow():null;notice(state,"participant","talent_evidence_decided","talent_evidence",r.id);return {error:null,success:"Sample review recorded."};
 };
 return recruiter?[
  {path:"recruit/talent",Component:TalentDirectory,loader:directory},
  {path:"recruit/talent/:candidateId",Component:CandidateProfile,loader:candidateLoader,action:candidateAction},
  {path:"recruit/pipeline",Component:RecruitPipeline,loader:interviews,action:interviewAction}
 ]:participant?[{path:"app/interviews",Component:ParticipantInterviews,loader:interviews,action:interviewAction},{path:"app/talent-evidence",Component:MyTalentEvidence,loader:evidenceLoader,action:evidenceAction}]:organizer?[{path:"organize/events/:eventId/talent-evidence",Component:ReviewTalentEvidence,loader:reviewLoader,action:reviewAction}]:[];
}
