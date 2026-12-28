import { useEffect, type RefObject } from "react";

/** The first paint and CSS glass lighting never depend on GSAP. Scroll-specific
 * work is loaded on actual scroll intent, not during hydration. */
export function useLandingMotion(root:RefObject<HTMLDivElement|null>,paused=false){
 useEffect(()=>{
  let stopped=false,started=false;let cleanup:(()=>void)|undefined;const el=root.current;
  if(!el||paused||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const detach=()=>{window.removeEventListener("scroll",start);window.removeEventListener("wheel",start);window.removeEventListener("touchstart",start);};
  function start(){
   if(stopped||started)return;started=true;detach();
   void Promise.all([import("gsap"),import("gsap/ScrollTrigger")]).then(([{gsap},{ScrollTrigger}])=>{
    if(stopped)return;gsap.registerPlugin(ScrollTrigger);const media=gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)",()=>{
     // Do not move visible copy on hydration or on a late first scroll.
     el!.querySelectorAll<HTMLElement>("[data-neon-reveal]").forEach(section=>{
      if(section.getBoundingClientRect().top<window.innerHeight)return;
      gsap.fromTo(section,{y:18},{y:0,duration:.85,ease:"power3.out",scrollTrigger:{trigger:section,start:"top 95%",once:true},clearProps:"transform"});
     });
     const scene=el!.querySelector(".neon-scene");if(scene)gsap.to(scene,{yPercent:8,ease:"none",scrollTrigger:{trigger:el!.querySelector(".neon-hero"),start:"top top",end:"bottom top",scrub:.6}});
     const visual=el!.querySelector(".neon-ops-stage");if(visual)gsap.fromTo(visual,{y:26},{y:-12,ease:"none",scrollTrigger:{trigger:visual,start:"top bottom",end:"bottom top",scrub:.9}});
    },el!);cleanup=()=>media.revert();
   }).catch(()=>{/* Optional motion must never block navigation. */});
  }
  window.addEventListener("scroll",start,{passive:true});window.addEventListener("wheel",start,{passive:true});window.addEventListener("touchstart",start,{passive:true});
  if(window.scrollY>0)start();
  return()=>{stopped=true;detach();cleanup?.();};
 },[root,paused]);
}
