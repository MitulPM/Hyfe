import {useEffect,useRef, type AnimationEvent, type FocusEvent, type KeyboardEvent, type PointerEvent, type UIEvent, type DragEvent} from "react";

type PressControl=HTMLButtonElement|HTMLAnchorElement;
type PressOrigin={x:number;y:number};

// These are machine intent tokens, not labels. The explicit opt-out and
// destructive variant remain the contract for business-specific operations.
const destructiveIntent=/(?:^|[-_\s])(?:archive|block|cancel|decline|delete|deny|denied|disable|leave|pause|publishing|reject|remove|report|restrict|restore|revoke|stop|unpublish|unregister|withdraw)(?:$|[-_\s])/i;
const intentNames=new Set(["action","intent","decision","operation","op","status","target_status"]);

export function isNonPositivePressIntent(value:string|undefined|null):boolean {
 return !!value&&destructiveIntent.test(value);
}

/** Locate only ordinary native, positive primary controls within the exact
 * current private theme root. A portaled theme root owns its own gesture:
 * the surrounding React tree's handler must not replay the press. */
export function findCarbonPressControl(target:EventTarget|null,root:HTMLElement):PressControl|null {
 if(!(target instanceof Element))return null;
 const control=target.closest(".carbon-button,.ButtonTrigger");
 if(!(control instanceof HTMLButtonElement||control instanceof HTMLAnchorElement))return null;
 if(control.closest(".hyfe-carbon")!==root)return null;
 if(control.closest('[data-carbon-press="off"]'))return null;
 if(control.matches(':disabled,[aria-disabled="true"],[aria-busy="true"],[data-disabled]')||control.closest('form[aria-busy="true"]'))return null;
 if(control instanceof HTMLAnchorElement&&!control.hasAttribute("href"))return null;
 const variant=control.dataset.carbonVariant;
 if(variant&&variant!=="default"&&variant!=="primary")return null;
 if([...control.classList].some(value=>/(?:^|[-:])(?:destructive|danger)(?:$|[-:])/i.test(value)))return null;
 if(control instanceof HTMLButtonElement&&intentNames.has(control.name)&&isNonPositivePressIntent(control.value))return null;
 if(control instanceof HTMLButtonElement&&control.form){
  for(const hidden of control.form.querySelectorAll<HTMLInputElement>('input[type="hidden"]')){
   if(intentNames.has(hidden.name)&&isNonPositivePressIntent(hidden.value))return null;
  }
 }
 return control;
}

export function carbonPressOrigin(rect:Pick<DOMRect,"left"|"top"|"width"|"height">,clientX:number,clientY:number):PressOrigin {
 const percent=(value:number,start:number,size:number)=>size>0&&Number.isFinite(value)&&Number.isFinite(start)&&Number.isFinite(size)?Math.min(100,Math.max(0,(value-start)/size*100)):50;
 return {x:percent(clientX,rect.left,rect.width),y:percent(clientY,rect.top,rect.height)};
}
function quietPress(control:PressControl):boolean {
 return !!control.closest('[data-carbon-motion="quiet"]')||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches||
  window.matchMedia("(forced-colors: active)").matches;
}
function clearPress(control:PressControl) {
 delete control.dataset.carbonPressState;
 control.style.removeProperty("--carbon-press-x");
 control.style.removeProperty("--carbon-press-y");
}

/** One delegated hook per private theme root. No React state, effect timers,
 * pointer capture, prevented defaults, native button activation or per-frame
 * layout reads. The CSS animation name alternates to restart a rapid press
 * without forcing a synchronous reflow. */
export function useCarbonPress() {
 const active=useRef<PressControl|null>(null);
 const fallback=useRef<number|null>(null);
 const clearTimer=()=>{if(fallback.current!==null){window.clearTimeout(fallback.current);fallback.current=null;}};
 const clear=()=>{
  clearTimer();
  if(active.current){clearPress(active.current);active.current=null;}
 };
 useEffect(()=>()=>{if(fallback.current!==null)window.clearTimeout(fallback.current);if(active.current)clearPress(active.current)},[]);
 const start=(control:PressControl,origin:()=>PressOrigin)=>{
  if(active.current&&active.current!==control)clear();
  clearTimer();
  const previous=control.dataset.carbonPressState;
  active.current=control;
  // Quiet/forced-color mode needs no pointer measurement or spatial motion.
  if(quietPress(control)){
   control.dataset.carbonPressState="quiet";
   control.style.removeProperty("--carbon-press-x");
   control.style.removeProperty("--carbon-press-y");
   return;
  }
  const {x,y}=origin();
  control.style.setProperty("--carbon-press-x",x+"%");
  control.style.setProperty("--carbon-press-y",y+"%");
  control.dataset.carbonPressState=previous==="a"?"b":"a";
  // One cleanup fallback per root, not an animation queue. If a pending
  // state cancels CSS animation before animationend, a stale data marker
  // must not replay when the control becomes available again.
  fallback.current=window.setTimeout(clear,350);
 };
 const release=(root:HTMLElement)=>{
  const control=active.current;
  if(control&&control.closest(".hyfe-carbon")===root&&
    (control.dataset.carbonPressState==="quiet"||!findCarbonPressControl(control,root)))clear();
 };
 return {
  onPointerDown(event:PointerEvent<HTMLElement>) {
   if(event.defaultPrevented||event.button!==0||event.isPrimary===false)return;
   const control=findCarbonPressControl(event.target,event.currentTarget);
   if(!control)return;
   start(control,()=>carbonPressOrigin(control.getBoundingClientRect(),event.clientX,event.clientY));
  },
  onPointerUp(event:PointerEvent<HTMLElement>) {
   release(event.currentTarget);
  },
  onPointerCancel(_event:PointerEvent<HTMLElement>){clear();},
  onDragStart(_event:DragEvent<HTMLElement>){clear();},
  onScrollCapture(_event:UIEvent<HTMLElement>){clear();},
  onKeyDown(event:KeyboardEvent<HTMLElement>) {
   if(event.defaultPrevented||event.repeat||event.altKey||event.ctrlKey||event.metaKey||(event.key!=="Enter"&&event.key!==" "))return;
   const control=findCarbonPressControl(event.target,event.currentTarget);
   if(!control||(control instanceof HTMLAnchorElement&&event.key===" "))return;
   start(control,()=>({x:50,y:50}));
  },
  onKeyUp(event:KeyboardEvent<HTMLElement>) {
   if(event.key==="Enter"||event.key===" ")release(event.currentTarget);
  },
  onBlur(event:FocusEvent<HTMLElement>) {
   if(active.current&&event.target===active.current)clear();
  },
  onAnimationEnd(event:AnimationEvent<HTMLElement>) {
   // The pseudo's animation event bubbles from its originating button.
   if(!active.current||event.target!==active.current)return;
   const state=active.current.dataset.carbonPressState;
   if((state==="a"&&event.animationName==="carbon-press-a")||(state==="b"&&event.animationName==="carbon-press-b"))clear();
  },
 };
}
