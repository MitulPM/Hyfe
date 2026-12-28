import { useEffect, useRef, useState, type PointerEvent } from "react";

/** Owner-selected live glass sculpture. The same geometric DOM is rendered
 * on the server and remains after hydration: no second renderer or swap. */
export function HeroSculpture({paused=false}:{paused?:boolean}) {
  const host=useRef<HTMLDivElement>(null);
  const [visible,setVisible]=useState(true);
  useEffect(()=>{
    const el=host.current;if(!el)return;
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));
    observer.observe(el);
    return ()=>observer.disconnect();
  },[]);
  function move(event:PointerEvent<HTMLDivElement>){
    if(paused||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const el=event.currentTarget,r=el.getBoundingClientRect();
    el.style.setProperty("--scene-pointer-x",String((event.clientX-r.left)/r.width-.5));
    el.style.setProperty("--scene-pointer-y",String((event.clientY-r.top)/r.height-.5));
  }
  function leave(event:PointerEvent<HTMLDivElement>){
    event.currentTarget.style.setProperty("--scene-pointer-x","0");
    event.currentTarget.style.setProperty("--scene-pointer-y","0");
  }
  return <div className="neon-scene" ref={host} aria-hidden="true" data-renderer="css" data-visible={visible?"yes":"no"} onPointerMove={move} onPointerLeave={leave}>
    <div className="neon-fallback" aria-hidden="true">
      <div className="neon-fallback-halo"/>
      <div className="neon-fallback-space">
        <div className="neon-fallback-ribbon r-one"/><div className="neon-fallback-ribbon r-two"/><div className="neon-fallback-ribbon r-three"/><div className="neon-fallback-ribbon r-four"/>
        {[0,1,2,3].map(i=><div className="neon-fallback-layer" key={i} style={{"--layer":i} as React.CSSProperties}><div/><span/></div>)}
        <div className="neon-fallback-core"/>
      </div>
    </div>
    <div className="neon-scene-vignette"/>
  </div>;
}
