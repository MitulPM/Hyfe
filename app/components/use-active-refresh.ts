import {useEffect,useRef} from "react";
import {useNavigation,useRevalidator} from "react-router";
export function useActiveRefresh(enabled=true,intervalMs=30000){
 const navigation=useNavigation(),revalidator=useRevalidator(),latest=useRef({navigation,revalidator}),last=useRef(0);
 latest.current={navigation,revalidator};
 useEffect(()=>{
  if(!enabled)return;
  const update=()=>{
   const {navigation,revalidator}=latest.current;
   if(document.visibilityState!=="visible"||!navigator.onLine||navigation.state!=="idle"||revalidator.state!=="idle"||Date.now()-last.current<5000)return;
   // Revalidation must not replace hidden request keys or a user's draft.
   const active=document.activeElement;
   if(active instanceof HTMLElement&&active.closest("form")&&(active.matches("input,textarea,select,[contenteditable]")||active.closest("details[open]")))return;
   if(Array.from(document.querySelectorAll("form textarea,form input:not([type=hidden]):not([type=checkbox]):not([type=radio])")).some(x=>x instanceof HTMLInputElement||x instanceof HTMLTextAreaElement?x.value!==x.defaultValue:false))return;
   last.current=Date.now();void revalidator.revalidate();
  };
  const timer=window.setInterval(update,intervalMs);
  window.addEventListener("focus",update);window.addEventListener("online",update);document.addEventListener("visibilitychange",update);
  return()=>{window.clearInterval(timer);window.removeEventListener("focus",update);window.removeEventListener("online",update);document.removeEventListener("visibilitychange",update)};
 },[enabled,intervalMs]);
}
