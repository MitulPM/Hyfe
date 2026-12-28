import { useEffect, type RefObject } from "react";

/** Motion is enhancement only: native scroll, honest SSR, and reduced motion. */
export function useLandingMotion(root:RefObject<HTMLDivElement|null>,paused=false){
 useEffect(()=>{
  let stopped=false;let cleanup:(()=>void)|undefined;
  const el=root.current;if(!el||paused)return;
  void Promise.all([import("gsap"),import("gsap/ScrollTrigger")]).then(([{gsap},{ScrollTrigger}])=>{
   if(stopped)return;
   gsap.registerPlugin(ScrollTrigger);
   const media=gsap.matchMedia();
   media.add("(prefers-reduced-motion: no-preference)",()=>{
    // Never leave essential content invisible on hydration or navigation.
    gsap.fromTo(el.querySelectorAll(".neon-hero-copy, .neon-hero .neon-actions"),{y:12},{y:0,duration:.9,stagger:.08,ease:"power3.out",clearProps:"transform"});
    el.querySelectorAll<HTMLElement>("[data-neon-reveal]").forEach(section=>{
     gsap.fromTo(section,{y:18},{y:0,duration:.85,ease:"power3.out",scrollTrigger:{trigger:section,start:"top 95%",once:true},clearProps:"transform"});
    });
    const scene=el.querySelector(".neon-scene");
    if(scene)gsap.to(scene,{yPercent:8,ease:"none",scrollTrigger:{trigger:el.querySelector(".neon-hero"),start:"top top",end:"bottom top",scrub:.6}});
    const visual=el.querySelector(".neon-ops-stage");
    if(visual)gsap.fromTo(visual,{y:26},{y:-12,ease:"none",scrollTrigger:{trigger:visual,start:"top bottom",end:"bottom top",scrub:.9}});
   },el);
   cleanup=()=>media.revert();
  }).catch(()=>{/* Animation is optional, never a navigation dependency. */});
  return ()=>{stopped=true;cleanup?.();};
 },[root,paused]);
}
