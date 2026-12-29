import {useEffect,useState} from "react";
import {Form,Link,useActionData} from "react-router";
import {ArrowRight} from "lucide-react";
import {eventTimeLabel} from "../domain/event-time";
import {type Interview,type InterviewView,type InterviewCounts,interviewHref,interviewViews} from "../domain/stage-b-recruitment";
import {ContextNav,RecordList,DetailInspector,Stack} from "./patterns";
import {Button} from "./ui/button";
import {Field,FormActions} from "./ui/field";
import {Textarea} from "./ui/input";
import {EmptyState,Status} from "./ui/feedback";
import {Dialog,DialogTrigger,DialogContent,DialogClose,DialogActions} from "./ui/overlay";
import "../styles-carbon-recruitment.css";
import {useProgressiveOverlay} from "./ui/progressive-overlay";
function Hidden({i}:{i:Interview}){return <><input type="hidden" name="id" value={i.id}/><input type="hidden" name="version" value={i.version}/></>}
const statusLabel={proposed:"Awaiting participant",scheduled:"Time accepted",declined:"Declined",cancelled:"Cancelled",completed:"Outcome recorded"};
function InterviewStatus({i}:{i:Interview}){return <Status kind={i.expired||i.conflict?"warning":i.status==="scheduled"?"success":"neutral"} label={statusLabel[i.status]}/>}
function Interval({i,full=false}:{i:Interview;full?:boolean}){return <div className={full?"career-time":"career-row-date"}><strong>{eventTimeLabel(i.proposed_start,i.timezone)} – {eventTimeLabel(i.proposed_end,i.timezone)}</strong><p>{i.timezone}{full&&<> · UTC: {eventTimeLabel(i.proposed_start,"UTC")} – {eventTimeLabel(i.proposed_end,"UTC")}</>}</p></div>}
export function InterviewQueueTabs({base,view,counts}:{base:"/app/interviews"|"/recruit/pipeline";view:InterviewView;counts:InterviewCounts|null}){
 const labels={all:"All",attention:"Needs attention",upcoming:"Upcoming",waiting:"Awaiting reply",history:"History"};
 return <ContextNav label="Interview filters" active={view} items={interviewViews.map(v=>({id:v,to:interviewHref(base,v),label:<>{labels[v]}{counts&&<span className="career-quiet" aria-label={counts[v]+" records"}> {counts[v]}</span>}</>}))}/>;
}
function BlockInterview({i,busy}:{i:Interview;busy:boolean}){const {fallbackRef,enhanced}=useProgressiveOverlay(),result=useActionData() as {success?:string;error?:string;blockId?:string}|undefined,error=result?.blockId===i.id?result.error:undefined;
 const [open,setOpen]=useState(!!error);
 useEffect(()=>{if(result?.success?.includes("blocked"))setOpen(false)},[result]);
 const body=<Form method="post"><Hidden i={i}/>{error&&<p role="alert" className="career-record-copy">{error}</p>}<DialogActions>{enhanced&&<DialogClose asChild><Button type="button" variant="outline" disabled={busy}>Keep account available</Button></DialogClose>}<Button variant="destructive" name="intent" value="block" disabled={busy}>Confirm block</Button></DialogActions></Form>;
 if(!enhanced)return <details ref={fallbackRef} className="carbon-native-action" open={!!error||undefined}><summary>Block this account</summary><p>Prevents new requests. Existing history remains recorded.</p>{body}</details>;
 return <Dialog open={open} onOpenChange={v=>{if(!busy)setOpen(v)}}><DialogTrigger asChild><Button type="button" variant="outline" disabled={busy}>Block this account</Button></DialogTrigger><DialogContent title="Block this account?" description="Prevents new requests from this account. Existing interview history stays recorded; cancellation remains separate." showClose={!busy}>{body}</DialogContent></Dialog>;
}
function InterviewDetails({i,participant,busy,base,view}:{i:Interview;participant:boolean;busy:boolean;base:"/app/interviews"|"/recruit/pipeline";view:InterviewView}){
 const result=useActionData() as {blockId?:string;error?:string}|undefined;
 return <article className="career-detail" data-interview-id={i.id}><DetailInspector title={i.candidate_id?<Link className="hyfe-pattern-textlink" to={"/recruit/talent/"+i.candidate_id}>{i.counterpart}</Link>:i.counterpart} backTo={interviewHref(base,view)} backLabel="Back to interviews" actions={<InterviewStatus i={i}/>}>
 <Stack gap="lg"><Interval i={i} full/>
 {i.expired&&<p className="career-quiet">Proposed time passed. {participant?"Decline to close the request.":"Cancel it before sending a new proposal."}</p>}
 {i.conflict&&<p className="career-quiet">This interval conflicts with another accepted Hyfe interview. Other calendar commitments are not checked.</p>}
 {i.message&&<div><h3 className="career-row-name">Context</h3><p className="career-record-copy">{i.message}</p></div>}
 {i.status==="proposed"&&participant&&<Form method="post" className="career-actions"><Hidden i={i}/>{i.can_accept&&<Button name="intent" value="accept" disabled={busy}>Accept exact time</Button>}<Button variant="outline" name="intent" value="decline" disabled={busy}>Decline</Button>{!i.can_accept&&!i.expired&&!i.conflict&&<p className="career-quiet">This proposal is no longer eligible to accept.</p>}</Form>}
 {i.status==="scheduled"&&<p className="career-quiet">Both parties agreed to this interval. It is not proof of attendance or an external calendar booking.</p>}
 {i.can_complete&&<Form method="post" className="career-form"><Hidden i={i}/><Field id={i.id+"-outcome"} label="Private recruiter outcome note" required><Textarea name="reason" rows={3} maxLength={500} placeholder="Record what was learned; do not imply a hire without evidence."/></Field><FormActions><Button name="intent" value="complete" disabled={busy}>Record outcome</Button></FormActions></Form>}
 {!participant&&i.outcome&&<div><h3 className="career-row-name">Private outcome note</h3><p className="career-record-copy">{i.outcome}</p></div>}
 <details className="career-disclosure" open={!!(result?.blockId===i.id&&result.error)||undefined}><summary>Activity and safety</summary><ol className="career-history">{i.history.map(t=><li key={t.version}><strong>{statusLabel[t.to_status as Interview["status"]]??t.to_status}</strong><div className="career-quiet">{eventTimeLabel(t.changed_at,"UTC")}</div>{t.reason&&<p>{t.reason}</p>}</li>)}</ol>
 {["proposed","scheduled"].includes(i.status)&&<Form method="post" className="career-form"><Hidden i={i}/><Field id={i.id+"-cancel"} label="Reason for cancellation" required><Textarea name="reason" rows={2} maxLength={500}/></Field><FormActions><Button variant="destructive" name="intent" value="cancel" disabled={busy}>Cancel interview</Button></FormActions></Form>}
 <BlockInterview i={i} busy={busy}/>
 </details></Stack></DetailInspector></article>;
}
export function InterviewList({items,participant,busy,view="all",focused=false}:{items:Interview[],participant:boolean,busy:boolean;view?:InterviewView;focused?:boolean}){
 const base=participant?"/app/interviews":"/recruit/pipeline";
 if(!items.length)return <EmptyState kind={focused?"no-permitted-work":view==="all"?"new":"filtered"} title={focused?"Interview unavailable":view==="all"?(participant?"No interview requests":"No interviews yet"):"No interviews in this view"} description={focused?"This request is not available in your account.":view==="all"?(participant?"Requests only arrive when you allow recruiter contact.":"Find participants who allow contact and propose an interview."):"Choose a different filter or check all interviews."} action={focused?<Link to={interviewHref(base,view)} className="workspace-secondary">View all interviews</Link>:undefined}/>;
 if(focused)return <Stack gap="lg">{items.map(i=><InterviewDetails key={i.id} i={i} participant={participant} busy={busy} base={base} view={view}/>)}</Stack>;
 return <RecordList items={items} getKey={i=>i.id} label="Interview requests" pending={busy} renderItem={i=><article className="career-row" data-interview-id={i.id}><div className="career-row-main"><h2 className="career-row-name"><Link className="hyfe-pattern-textlink" to={base+"?"+new URLSearchParams({focus:i.id,...(view!=="all"?{view}:{})})}>{i.counterpart} <ArrowRight size={14} aria-hidden="true" className="inline"/></Link></h2><InterviewStatus i={i}/>{i.expired&&<p className="career-row-meta">Proposed time passed</p>}{i.conflict&&<p className="career-row-meta">Conflicts with an accepted Hyfe interval</p>}{i.message&&<p className="career-row-meta career-record-copy mt-2">{i.message}</p>}</div><Interval i={i}/></article>}/>;
}
