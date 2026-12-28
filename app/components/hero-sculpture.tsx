import { useEffect, useRef, useState, type PointerEvent } from "react";

/** A live geometric fallback, never a static hero picture. */
function CircuitFallback() {
  return <div className="neon-fallback" aria-hidden="true">
    <div className="neon-fallback-halo"/><div className="neon-fallback-space">
      <div className="neon-fallback-ribbon r-one"/><div className="neon-fallback-ribbon r-two"/><div className="neon-fallback-ribbon r-three"/><div className="neon-fallback-ribbon r-four"/>
      {[0,1,2,3].map(i=><div className="neon-fallback-layer" key={i} style={{"--layer":i} as React.CSSProperties}><div/><span/></div>)}
      <div className="neon-fallback-core"/>
    </div>
  </div>;
}

/** WebGL is progressive enhancement. All product copy and navigation are SSR HTML. */
export function HeroSculpture({paused=false}:{paused?:boolean}) {
  const host=useRef<HTMLDivElement>(null);
  const controller=useRef<{setPaused:(value:boolean)=>void;dispose:()=>void}|null>(null);
  const pausedRef=useRef(paused);
  useEffect(()=>{pausedRef.current=paused;controller.current?.setPaused(paused)},[paused]);
  const [ready,setReady]=useState(false);
  const [visible,setVisible]=useState(true);
  useEffect(()=>{
    const el=host.current;if(!el)return;
    let cancelled=false;let pendingContext:WebGL2RenderingContext|null=null;
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));
    observer.observe(el);
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    async function start(){
      try {
        // Test capability before downloading the optional 3D engine. A single
        // context is reused when mounting instead of opening two GPU contexts.
        const canvas=document.createElement("canvas");
        const context=canvas.getContext("webgl2",{alpha:true,antialias:true,powerPreference:"low-power"});
        if(!context)return;
        pendingContext=context;
        const { mountCircuit }=await import("./hero-circuit.client");
        if(cancelled||!el)return;
        controller.current=mountCircuit(el,()=>{if(!cancelled)setReady(true)},()=>{if(!cancelled)setReady(false)},motion.matches,canvas,context);
        pendingContext=null;controller.current.setPaused(pausedRef.current);
      } catch { pendingContext?.getExtension("WEBGL_lose_context")?.loseContext();pendingContext=null;if(!cancelled)setReady(false); }
    }
    void start();
    return ()=>{cancelled=true;observer.disconnect();pendingContext?.getExtension("WEBGL_lose_context")?.loseContext();pendingContext=null;controller.current?.dispose();controller.current=null;};
  },[]);
  function move(event:PointerEvent<HTMLDivElement>){
    if(paused||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const el=event.currentTarget,r=el.getBoundingClientRect();
    el.style.setProperty("--scene-pointer-x",String((event.clientX-r.left)/r.width-.5));
    el.style.setProperty("--scene-pointer-y",String((event.clientY-r.top)/r.height-.5));
  }
  function leave(event:PointerEvent<HTMLDivElement>){event.currentTarget.style.setProperty("--scene-pointer-x","0");event.currentTarget.style.setProperty("--scene-pointer-y","0");}
  return <div className="neon-scene" aria-hidden="true" data-renderer={ready?"webgl":"css"} data-visible={visible?"yes":"no"} onPointerMove={move} onPointerLeave={leave}>
    <CircuitFallback/>
    <div ref={host} className="neon-canvas" />
    <div className="neon-scene-vignette"/>
  </div>;
}
