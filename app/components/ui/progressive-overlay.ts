import {useEffect,useRef,useState} from "react";
/** A native disclosure/form is the SSR and no-script path. Upgrade to the
 * reviewed interactive overlay only after hydration, and never replace an
 * already-open native editor (which may contain user input or a server error).
 * Consumers render either fallback or enhancement, never both. */
export function useProgressiveOverlay(){
 const fallbackRef=useRef<HTMLDetailsElement>(null),[enhanced,setEnhanced]=useState(false);
 useEffect(()=>{if(fallbackRef.current&&!fallbackRef.current.open)setEnhanced(true)},[]);
 return {fallbackRef,enhanced};
}
