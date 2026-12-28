import { useState } from "react";
import { ArrowRight, CalendarDays, Check, CheckCircle2, Code2, Compass, LayoutGrid, UsersRound, ClipboardCheck, ChevronDown, LockKeyhole, Sparkles } from "lucide-react";

const stages = [
  { title: "Discover", heading: "Find a weekend worth building.", detail: "See the event, format and team rules before registering.", icon: Compass },
  { title: "Team up", heading: "Get your team together.", detail: "Start an event-scoped team and invite other participants.", icon: UsersRound },
  { title: "Submit", heading: "Let the work speak for itself.", detail: "Keep the final project, demo and links together.", icon: Code2 },
  { title: "Review", heading: "Bring the event to a close.", detail: "Organizers and assigned judges review submissions and record outcomes.", icon: ClipboardCheck },
] as const;

export function LandingDemo() {
  const [step,setStep] = useState(0);
  const [registered,setRegistered] = useState(false);
  const [team,setTeam] = useState(false);
  const [submitted,setSubmitted] = useState(false);
  const active=stages[step];
  function advance() { if(step===0) setRegistered(true); if(step===1) setTeam(true); if(step===2) setSubmitted(true); if(step<3)setStep(step+1); }
  const done=[registered,team,submitted,false];
  const available=[true,registered,team,submitted];
  const action = ["Register in example","Create example team","Submit example project",""];
  function reset(){setStep(0);setRegistered(false);setTeam(false);setSubmitted(false);}
  return <section className="hx-playground" id="workflow" aria-labelledby="workflow-heading">
    <div className="hx-wrap">
      <div className="hx-intro"><h2 id="workflow-heading">A whole hackathon.<br/>Here, in one place.</h2><p>Try the journey. Each action brings the next piece of the event into focus.</p></div>
      <div className="hx-demo">
        <div className="hx-demo-top"><span className="hx-demo-logo"><LayoutGrid size={18}/> Event workspace</span><span className="hx-demo-label"><span/> Interactive example · no live data</span><button type="button" onClick={reset}>Reset</button></div>
        <div className="hx-demo-body">
          <aside className="hx-demo-aside"><div className="hx-example-event"><span><Sparkles size={18}/></span><div><strong>Build Weekend</strong><small>Example hackathon</small></div><ChevronDown size={14}/></div><div className="hx-demo-steps" aria-label="Hackathon journey">{stages.map((s,i)=><button key={s.title} type="button" aria-pressed={i===step} className={i===step?"is-active":""} onClick={()=>setStep(i)}><s.icon size={18}/><span>{s.title}</span>{done[i]&&<Check size={15}/>}</button>)}</div><p><LockKeyhole size={14}/> Sample actions never touch your account.</p></aside>
          <div className="hx-demo-main">
            <div className="hx-demo-breadcrumb"><span>Build Weekend</span><span>/</span><b>{active.title}</b></div>
            <div className="hx-demo-stage" key={step} aria-live="polite">
              <div className="hx-demo-stage-header"><active.icon size={25} strokeWidth={1.6}/><h3>{active.heading}</h3><p>{active.detail}</p></div>
              {step===0&&<div className="hx-sample-event"><div className="hx-event-cover"><span>BUILD<br/>WEEKEND<span className="hx-event-dot">.</span></span><div className="neon-demo-event-art" aria-hidden="true"><i/><i/><i/></div></div><div className="hx-event-info"><div><CalendarDays size={16}/><span>Two-day event</span></div><div><UsersRound size={16}/><span>Teams of 2–4</span></div><div><CheckCircle2 size={16}/><span>{registered?"Registered in example":"Registration open"}</span></div></div></div>}
              {step===1&&<div className="hx-mock-list"><div className="hx-mock-row"><span className="hx-orbit"><UsersRound size={22}/></span><div><b>Team Orbit</b><small>{team?"Example team created":"Your proposed team"}</small></div><span className="hx-mock-status">{team?"Created":"Draft"}</span></div><div className="hx-mock-row"><span className="hx-avatar">Y</span><div><b>You</b><small>Team lead</small></div><span>Member</span></div><div className="hx-mock-row"><span className="hx-avatar open">+</span><div><b>Open team spot</b><small>Invite registered participants in the app</small></div></div></div>}
              {step===2&&<div className="hx-mock-list"><div className="hx-mock-row"><span className="hx-orbit"><Code2 size={22}/></span><div><b>Orbit / Project</b><small>A tool for finding shared study time</small></div><span className="hx-mock-status">{submitted?"Submitted":"Draft"}</span></div><div className="hx-mock-row"><CheckCircle2 size={19}/><div><b>Project summary</b><small>Example evidence attached</small></div></div><div className="hx-mock-row"><CheckCircle2 size={19}/><div><b>Demo and repository</b><small>Example links attached</small></div></div></div>}
              {step===3&&<div className="hx-review"><div className="hx-mock-row"><span className="hx-orbit"><ClipboardCheck size={22}/></span><div><b>Orbit / Project</b><small>{submitted?"Ready for assigned review":"No example submission yet"}</small></div><span className="hx-mock-status">{submitted?"Awaiting review":"Not submitted"}</span></div><div className="hx-review-rubric"><span>Problem clarity</span><span>Implementation</span><span>Presentation</span></div><p>Judging is role-restricted. No score is generated by this example.</p></div>}
              <div className="hx-demo-actions">{step===3?<span><CheckCircle2 size={18}/> {submitted?"You’ve reached the review stage.":"Submit the example to complete the journey."}</span>:<><button type="button" className="hx-demo-primary" disabled={!available[step]} onClick={advance}>{done[step]?"Continue":action[step]} <ArrowRight size={17}/></button>{!available[step]&&<small>Complete {stages[step-1].title.toLowerCase()} first.</small>}</>}</div>
            </div>
          </div>
        </div>
      </div>
      <p className="hx-demo-note">A simulated walk-through of the experience. Actual events and permissions depend on your workspace.</p>
    </div>
  </section>;
}
