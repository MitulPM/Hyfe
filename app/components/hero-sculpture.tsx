import { useEffect, useRef, useState, type PointerEvent } from "react";

/** Small, bounded variation for each complete lighting pass. The CSS
 * start/end pose is fixed, so a new pass never changes the sculpture or
 * snaps the reflection to a different angle at the loop boundary. */
export function glassLightVariation(random:()=>number=Math.random) {
  const between=(min:number,max:number)=>min+Math.round(random()*(max-min));
  return {
    "--light-turn-a":`${between(8,19)}deg`,
    "--light-turn-b":`${between(-23,-12)}deg`,
    "--light-turn-c":`${between(14,26)}deg`,
    "--light-turn-d":`${between(-18,-7)}deg`,
    "--light-travel-a":`${between(78,96)}%`,
    "--light-travel-b":`${between(-36,-21)}%`,
    "--light-travel-c":`${between(46,70)}%`,
    "--light-lift-a":`${between(-9,-4)}%`,
    "--light-lift-b":`${between(-6,2)}%`,
    "--light-lift-c":`${between(2,8)}%`,
  };
}

/** Owner-selected live glass sculpture. The same geometric DOM is rendered
 * on the server and remains after hydration: no second renderer or swap. */
export function HeroSculpture({paused=false}:{paused?:boolean}) {
  const host=useRef<HTMLDivElement>(null);
  const pointerFrame=useRef(0);const pointer=useRef<{x:number;y:number}|null>(null);
  const [visible,setVisible]=useState(true);
  useEffect(()=>{
    const el=host.current;if(!el)return;
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));
    observer.observe(el);
    const top=el.querySelectorAll(".neon-fallback-layer>span")[3];
    const vary=()=>Object.entries(glassLightVariation()).forEach(([key,value])=>el.style.setProperty(key,value));
    const next=(event:AnimationEvent)=>{
      if(event.target===top&&event.animationName==="neon-glass-light")vary();
    };
    vary();
    el.addEventListener("animationiteration",next);
    return ()=>{observer.disconnect();el.removeEventListener("animationiteration",next);cancelAnimationFrame(pointerFrame.current);pointerFrame.current=0;};
  },[]);
  function move(event:PointerEvent<HTMLDivElement>){
    if(paused||event.pointerType==="touch"||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    pointer.current={x:event.clientX,y:event.clientY};
    if(pointerFrame.current)return;
    pointerFrame.current=requestAnimationFrame(()=>{pointerFrame.current=0;const el=host.current,p=pointer.current;if(!el||!p)return;const r=el.getBoundingClientRect();if(!r.width||!r.height)return;el.style.setProperty("--scene-pointer-x",String((p.x-r.left)/r.width-.5));el.style.setProperty("--scene-pointer-y",String((p.y-r.top)/r.height-.5));});
  }
  function leave(event:PointerEvent<HTMLDivElement>){
    cancelAnimationFrame(pointerFrame.current);pointerFrame.current=0;pointer.current=null;
    event.currentTarget.style.setProperty("--scene-pointer-x","0");event.currentTarget.style.setProperty("--scene-pointer-y","0");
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
