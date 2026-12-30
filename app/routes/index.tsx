import "../styles-neon-landing.css";
import "../styles-landing-demo.css";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowUpRight, ArrowDown, ArrowRight, CalendarDays, UsersRound, ClipboardCheck, BriefcaseBusiness, Handshake, ShieldCheck, Check, Code2, Compass, LockKeyhole, Fingerprint, GitBranch, Pause, Play, Menu, X } from "lucide-react";
import { Brand } from "../components/brand";
import { LandingDemo } from "../components/landing-demo";
import { HeroSculpture } from "../components/hero-sculpture";
import { useLandingMotion } from "../components/landing-motion";

export const headers=()=>({"Cache-Control":"no-store"});
export const meta=()=>[
 {title:"Hyfe — The hackathon starts here"},
 {name:"description",content:"Discover hackathons, form your team, manage the event and share the work in one connected workspace."},
 {property:"og:title",content:"Hyfe — The hackathon starts here"},
 {property:"og:description",content:"One workspace for the entire hackathon journey."},
 {property:"og:type",content:"website"},
 {property:"og:site_name",content:"Hyfe"},
 {property:"og:url",content:"https://hyfe.mitul-kumar.workers.dev/"},
 {property:"og:image",content:"https://hyfe.mitul-kumar.workers.dev/hyfe-social.jpg"},
 {property:"og:image:type",content:"image/jpeg"},
 {property:"og:image:width",content:"1200"},
 {property:"og:image:height",content:"627"},
 {property:"og:image:alt",content:"Hyfe. Hackathons, connected. Four luminous lime glass paths converge into one event."},
 {name:"twitter:card",content:"summary_large_image"},
 {name:"twitter:title",content:"Hyfe — The hackathon starts here"},
 {name:"twitter:description",content:"One workspace for the entire hackathon journey."},
 {name:"twitter:image",content:"https://hyfe.mitul-kumar.workers.dev/hyfe-social.jpg"},
];

const roles = [
  { name: "Participants", title: "Your team. Your idea. Your next move.", description: "Find the right event, meet the builders, and take your project from a first thought to a finished submission.", steps: ["Discover and register", "Form a team", "Submit your project"], icon: UsersRound },
  { name: "Organizers", title: "Make every moving part move together.", description: "Prepare the event, coordinate registrations and teams, and bring submissions and judging into the same workspace.", steps: ["Prepare and publish", "Coordinate participation", "Review event outcomes"], icon: CalendarDays },
  { name: "Judges", title: "Give every project a fair look.", description: "Access your assigned projects and assess submissions against the event rubric.", steps: ["Accept an invitation", "Review submissions", "Record assessments"], icon: ClipboardCheck },
  { name: "Recruiters", title: "Meet people through what they build.", description: "Explore opted-in talent and project evidence, and coordinate opportunities with consent.", steps: ["Find opted-in talent", "Request contact", "Coordinate opportunities"], icon: BriefcaseBusiness },
  { name: "Sponsors", title: "Support the people doing the work.", description: "Explore sponsorship opportunities and event outcomes, with access tied to your role.", steps: ["Explore packages", "Coordinate sponsorship", "Review reported outcomes"], icon: Handshake },
] as const;
const questions=[
 ["Can I browse events without an account?","Yes. Published events are public. Sign in to register or manage your own work."],
 ["Who can organize a hackathon?","You need an approved organizer role to create and publish an event."],
 ["Can recruiters see my profile?","Not by default. Visibility and contact permissions are explicit choices."],
 ["Does Hyfe verify my credentials?","No. Hyfe records participation and reported outcomes; it does not independently verify attendance or credentials."]
];
const phases=[{name:"Discover",icon:Compass},{name:"Register",icon:CalendarDays},{name:"Build",icon:GitBranch},{name:"Submit",icon:Code2},{name:"Review",icon:ClipboardCheck}];
export default function Landing() {
  const root=useRef<HTMLDivElement>(null);
  const [paused,setPaused]=useState(false);
  const [reduced,setReduced]=useState(false);
  const motionLabel=reduced?(paused?"Play light":"Pause light"):(paused?"Resume motion":"Pause motion");
  const [hydrated,setHydrated]=useState(false);
  const [menuOpen,setMenuOpen]=useState(false);
  const menuButton=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    const preference=window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync=()=>setReduced(preference.matches);
    sync();setHydrated(true);
    preference.addEventListener("change",sync);
    return ()=>preference.removeEventListener("change",sync);
  },[]);
  useLandingMotion(root,paused||reduced);
  const [selected,setSelected]=useState(0);
  const role=roles[selected]; const Icon=role.icon;
  return <div className="neon-landing" ref={root} data-paused={paused?"yes":"no"} data-client-ready={hydrated?"yes":"no"}>
    <header className="neon-nav"><div className="neon-wrap neon-nav-inner"><Brand/><nav aria-label="Main navigation"><a href="#workflow">Product</a><a href="#roles">Who it’s for</a><Link prefetch="intent" to="/events">Explore events</Link></nav><div className="neon-nav-actions"><Link to="/app" className="neon-button neon-button-small">Open workspace <ArrowUpRight size={16}/></Link><button ref={menuButton} type="button" className="neon-mobile-menu" aria-label={menuOpen?"Close navigation":"Open navigation"} aria-expanded={menuOpen} aria-controls="mobile-landing-nav" onClick={()=>setMenuOpen(v=>!v)}>{menuOpen?<X size={20}/>:<Menu size={20}/>}</button></div></div><nav id="mobile-landing-nav" hidden={!menuOpen} className="neon-mobile-nav" aria-label="Mobile navigation" onKeyDown={event=>{if(event.key==="Escape"){setMenuOpen(false);menuButton.current?.focus();}}}><a href="#workflow" onClick={()=>setMenuOpen(false)}>Product <ArrowRight size={16}/></a><a href="#roles" onClick={()=>setMenuOpen(false)}>Who it’s for <ArrowRight size={16}/></a><Link prefetch="intent" to="/events" onClick={()=>setMenuOpen(false)}>Explore events <ArrowRight size={16}/></Link></nav></header>
    <div className="neon-main">
      <section className="neon-hero" aria-labelledby="hero-title">
        <div className="neon-hero-grid"/>
        <HeroSculpture paused={paused}/>
        <div className="neon-wrap neon-hero-inner">
          <div className="neon-hero-copy"><h1 id="hero-title">The hackathon<br/>starts <em>here.</em></h1><p>One workspace to find your people, build together, and turn a good idea into a great project.</p><div className="neon-actions"><Link prefetch="intent" to="/events" className="neon-button">Explore hackathons <ArrowUpRight size={20}/></Link><a href="#workflow" className="neon-text-link">See it in action <ArrowDown size={17}/></a></div></div>
          <div className="neon-scene-caption"><span className="neon-indicator"/> <span>Many paths.<br/>One shared purpose.</span></div>
        </div>
        <div className="neon-hero-bottom neon-wrap"><span>Discover. Collaborate. Create.</span><a href="#workflow" aria-label="Explore the next section"><ArrowDown size={19}/></a><button className="neon-motion-toggle" type="button" aria-pressed={paused} title={reduced?"Only the gentle glass lighting plays; the sculpture stays still.":undefined} onClick={()=>setPaused(v=>!v)}>{paused?<Play size={14}/>:<Pause size={14}/>} {motionLabel}</button></div>
      </section>
      <section className="neon-continuity"><div className="neon-wrap"><div data-neon-reveal className="neon-continuity-copy"><h2>The entire event, in sync.</h2><p>Stop juggling links, forms and chat threads. Keep the whole event together, from the first registration to the final review.</p></div><div className="neon-track" aria-label="Hackathon lifecycle">{phases.map((p,i)=><div key={p.name} className="neon-track-item"><span className="neon-track-icon"><p.icon size={23} strokeWidth={1.6}/></span><b>{p.name}</b>{i<phases.length-1&&<div className="neon-track-wire"/>}</div>)}</div></div></section>
      <LandingDemo/>
      <section id="organizers" className="neon-ops"><div className="neon-wrap neon-ops-grid">
        <div className="neon-ops-copy" data-neon-reveal><span className="neon-context"><CalendarDays size={17}/> For event organizers</span><h2>Less admin.<br/>More <em>building.</em></h2><p>Publish your hackathon, manage the people joining it, and keep the work and outcomes together.</p><Link to="/organize" className="neon-text-link">Open organizer workspace <ArrowRight size={17}/></Link></div>
        <div className="neon-ops-stage" aria-label="Example event organizer workspace"><div className="neon-ops-beacon"/><div className="neon-ops-window"><div className="neon-window-top"><span><span className="neon-indicator"/> Event operations</span><span>Example</span></div><div className="neon-window-name"><div className="neon-window-symbol"><CalendarDays size={30} strokeWidth={1.4}/></div><div><b>Build Weekend</b><small>Event workspace</small></div></div><div className="neon-ops-checklist">{[["Prepare event","Draft ready"],["Registrations","Track participants"],["Team formation","Coordinate members"],["Projects","Review submissions"],["Judging","Set up the rubric"]].map(([name,status],i)=><div key={name}><span className={i===0?"complete":""}>{i===0?<Check size={14}/>:<span/>}</span><strong>{name}</strong><small>{status}</small></div>)}</div></div><div className="neon-ops-footer"><span>Everything connected to the event.</span><span>Illustrative preview</span></div></div>
      </div></section>
      <section id="roles" className="neon-roles"><div className="neon-wrap">
        <div className="neon-section-head" data-neon-reveal><h2>Five perspectives.<br/>One event.</h2><p>Each person has a different job. They all work from the same event record.</p></div>
        <div className="neon-role-layout"><div className="neon-network" role="group" aria-label="Choose a role"><div className="neon-network-core"><strong>hyfe<span>.</span></strong><span>Shared event</span></div><svg className="neon-network-connections" viewBox="0 0 480 400" aria-hidden="true"><circle cx="240" cy="200" r="126" fill="none" stroke="currentColor" strokeDasharray="3 8"/>{[0,1,2,3,4].map(i=>{const a=-Math.PI/2+i*2*Math.PI/5;return <path key={i} d={`M 240 200 L ${240+Math.cos(a)*156} ${200+Math.sin(a)*156}`} className={selected===i?"active":""}/>})}</svg>{roles.map((r,i)=><button key={r.name} type="button" aria-pressed={i===selected} onClick={()=>setSelected(i)} className={`neon-role-node role-${i}${i===selected?" selected":""}`}><r.icon size={23} strokeWidth={1.5}/><span>{r.name}</span></button>)}</div>
        <div className="neon-role-detail" key={selected} aria-live="polite"><span className="neon-context"><Icon size={18}/>{role.name}</span><h3>{role.title}</h3><p>{role.description}</p><ol>{role.steps.map(step=><li key={step}><span><Check size={13}/></span>{step}</li>)}</ol></div></div>
      </div></section>
      <section className="neon-outcomes"><div className="neon-wrap neon-outcomes-grid"><div className="neon-project-sheet"><div className="neon-window-top"><span><Code2 size={16}/> Project record</span><span>Example</span></div><div className="neon-project-top"><div className="neon-project-art"><span className="neon-project-ring"/><span className="neon-project-ring"/><span className="neon-project-ring"/><span className="neon-project-center">O</span></div><div><small>BUILD WEEKEND / TEAM ORBIT</small><h3>Orbit</h3><p>A tool for finding shared study time.</p><span className="neon-sample-pill"><span/> Awaiting review</span></div></div><div className="neon-project-meta"><span><Code2 size={17}/> Repository</span><span><ClipboardCheck size={17}/> Demo and description</span></div></div><div className="neon-outcome-copy" data-neon-reveal><h2>Keep the work<br/>that matters.</h2><p>Your submission, demo and supporting links belong to one project record. Assigned judges can review the work in context.</p><Link to="/app/submissions" className="neon-text-link">View your projects <ArrowRight size={17}/></Link></div></div></section>
      <section className="neon-trust"><div className="neon-wrap"><div className="neon-section-head" data-neon-reveal><h2>Participation,<br/>on your terms.</h2><p>Good collaboration depends on clear boundaries.</p></div><div className="neon-trust-grid"><article><Fingerprint size={29} strokeWidth={1.5}/><h3>Your visibility is your choice.</h3><p>Recruiter visibility and contact permissions start private and can be changed in your settings.</p></article><article><LockKeyhole size={29} strokeWidth={1.5}/><h3>Access follows the role.</h3><p>Only approved roles can manage privileged event operations. Judges see their assigned work.</p></article><article><ShieldCheck size={29} strokeWidth={1.5}/><h3>Evidence without false claims.</h3><p>Participation and reported outcomes are records, not independently verified credentials.</p></article></div><Link to="/privacy" className="neon-text-link">Learn about privacy <ArrowRight size={17}/></Link></div></section>
      <section className="neon-faq"><div className="neon-wrap neon-faq-grid"><h2>Good to know.</h2><div>{questions.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></div></section>
      <section className="neon-final"><div className="neon-final-glow"/><div className="neon-wrap neon-final-inner" data-neon-reveal><div><h2>Make something<br/>worth sharing.</h2><p>Find the event that brings your next idea to life.</p></div><Link prefetch="intent" to="/events" className="neon-button">Explore hackathons <ArrowUpRight size={22}/></Link></div></section>
    </div>
    <footer className="neon-footer"><div className="neon-wrap"><Brand/><p>Hackathons, connected. <small>Development beta</small></p><nav aria-label="Footer navigation"><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><Link to="/support">Support</Link></nav></div></footer>
  </div>;
}
