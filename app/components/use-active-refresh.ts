import {useEffect,useEffectEvent,useRef} from "react";
import {useNavigation,useRevalidator} from "react-router";
export function useActiveRefresh(enabled=true,intervalMs=30000){
 const navigation=useNavigation(),revalidator=useRevalidator(),last=useRef(Number.NEGATIVE_INFINITY);
 const refresh=useEffectEvent(()=>{
   if(document.visibilityState!=="visible"||!navigator.onLine||navigation.state!=="idle"||revalidator.state!=="idle"||performance.now()-last.current<5000)return;
   // Revalidation must not replace hidden request keys or a user's draft.
   const active=document.activeElement;
   if(active instanceof HTMLElement&&active.closest("form")&&(active.matches("input,textarea,select,[contenteditable]")||active.closest("details[open]")))return;
   if(Array.from(document.querySelectorAll("form textarea,form input:not([type=hidden]):not([type=checkbox]):not([type=radio])")).some(x=>x instanceof HTMLInputElement||x instanceof HTMLTextAreaElement?x.value!==x.defaultValue:false))return;
   last.current=performance.now();void revalidator.revalidate();
 });
 useEffect(()=>{
  if(!enabled)return;
  const update=()=>refresh();
  const timer=window.setInterval(update,intervalMs);
  window.addEventListener("focus",update);window.addEventListener("online",update);document.addEventListener("visibilitychange",update);
  return()=>{window.clearInterval(timer);window.removeEventListener("focus",update);window.removeEventListener("online",update);document.removeEventListener("visibilitychange",update)};
 },[enabled,intervalMs]);
}
