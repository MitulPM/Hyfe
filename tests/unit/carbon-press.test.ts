// @vitest-environment happy-dom
import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {act,createElement} from "react";
import {createRoot,type Root} from "react-dom/client";
import {Button} from "../../app/components/ui/button";
import {carbonPressOrigin,findCarbonPressControl,isNonPositivePressIntent,useCarbonPress} from "../../app/design-system/press";

(globalThis as typeof globalThis&{IS_REACT_ACT_ENVIRONMENT:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
let container:HTMLDivElement,root:Root|undefined;
const onClick=vi.fn();
const onSubmit=vi.fn();
function Example({quiet=false}:{quiet?:boolean}){
 const handlers=useCarbonPress();
 return createElement("div",{className:"hyfe-carbon",...handlers},
  createElement("div",{className:"hyfe-carbon",...handlers,...(quiet?{"data-carbon-motion":"quiet"}:{})},
   createElement("form",{onSubmit:(event:React.FormEvent)=>{event.preventDefault();onSubmit();}},
    createElement(Button,{type:"submit",onClick, id:"native-button"},"Save"),
    createElement("a",{className:"ButtonTrigger",href:"/events",id:"legacy-link"},"Discover"),
    createElement(Button,{variant:"destructive",type:"button",id:"danger"},"Delete"),
    createElement("button",{className:"ButtonTrigger",type:"button",disabled:true,id:"disabled"},"Disabled"),
    createElement("button",{className:"ButtonTrigger",type:"button","aria-disabled":"true",id:"aria-disabled"},"Unavailable"),
    createElement("button",{className:"ButtonTrigger",type:"button","data-carbon-press":"off",id:"off"},"Quiet action"),
    createElement(Button,{id:"implicit-submit"},"Implicit form submit")
   ),
   createElement("form",null,
    createElement("input",{type:"hidden",name:"intent",value:"publishing"}),
    createElement("button",{className:"ButtonTrigger",id:"incident"},"Confirm pause")
   )
  ),
  createElement("button",{className:"ButtonTrigger",type:"button",id:"outer"},"Other action")
 );
}
beforeEach(()=>{
 vi.useFakeTimers({toFake:["setTimeout","clearTimeout"]});
 onClick.mockClear();onSubmit.mockClear();
 container=document.createElement("div");
 document.body.append(container);
 root=createRoot(container);
});
afterEach(()=>{
 if(root)act(()=>root!.unmount());
 root=undefined;container.remove();vi.useRealTimers();vi.restoreAllMocks();
});
function render(quiet=false){act(()=>root!.render(createElement(Example,{quiet})))}
function button(id:string){return container.querySelector<HTMLButtonElement>("#"+id)!}
function gesture(element:HTMLElement,type:string="pointerdown",options:PointerEventInit={}){
 const event=new PointerEvent(type,{bubbles:true,cancelable:true,button:0,isPrimary:true,clientX:35,clientY:30,...options});
 act(()=>element.dispatchEvent(event));return event;
}
function key(element:HTMLElement,type:string,name:string,repeat=false){
 const event=new KeyboardEvent(type,{bubbles:true,cancelable:true,key:name,repeat});
 act(()=>element.dispatchEvent(event));return event;
}
describe("Carbon Glass private primary press",()=>{
 it("calculates normalized origin, clamps edges, and never divides by zero",()=>{
  expect(carbonPressOrigin({left:10,top:20,width:100,height:40},35,30)).toEqual({x:25,y:25});
  expect(carbonPressOrigin({left:10,top:20,width:100,height:40},250,0)).toEqual({x:100,y:0});
  expect(carbonPressOrigin({left:0,top:0,width:0,height:0},12,20)).toEqual({x:50,y:50});
 });
 it("handles one event at the nearest private root, restarts without remeasure beyond one press, and cleans cancelled effects",()=>{
  render();
  const control=button("native-button");
  const box=vi.spyOn(control,"getBoundingClientRect").mockReturnValue({left:10,top:20,width:100,height:40} as DOMRect);
  expect(gesture(control).defaultPrevented).toBe(false);
  expect(control.dataset.carbonPressState).toBe("a");
  expect(control.style.getPropertyValue("--carbon-press-x")).toBe("25%");
  expect(box).toHaveBeenCalledTimes(1);
  gesture(control);
  expect(control.dataset.carbonPressState).toBe("b");
  expect(box).toHaveBeenCalledTimes(2);
  gesture(control,"pointercancel");
  expect(control.dataset.carbonPressState).toBeUndefined();
  expect(control.style.getPropertyValue("--carbon-press-x")).toBe("");
  gesture(control);
  act(()=>vi.advanceTimersByTime(351));
  expect(control.dataset.carbonPressState).toBeUndefined();
 });
 it("retains native submit and click semantics, including existing implicit submit buttons",()=>{
  render();
  const control=button("native-button");
  act(()=>control.click());
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(onSubmit).toHaveBeenCalledTimes(1);
  expect(button("implicit-submit").getAttribute("type")).toBeNull();
  act(()=>button("implicit-submit").click());
  expect(onSubmit).toHaveBeenCalledTimes(2);
 });
 it("uses the keyboard center without overriding native keyboard/link actions",()=>{
  render();
  const control=button("native-button");
  const measure=vi.spyOn(control,"getBoundingClientRect");
  expect(key(control,"keydown","Enter").defaultPrevented).toBe(false);
  expect(control.style.getPropertyValue("--carbon-press-x")).toBe("50%");
  expect(control.style.getPropertyValue("--carbon-press-y")).toBe("50%");
  expect(measure).not.toHaveBeenCalled();
  const prior=control.dataset.carbonPressState;
  key(control,"keydown","Enter",true);
  expect(control.dataset.carbonPressState).toBe(prior);
  const link=container.querySelector<HTMLAnchorElement>("#legacy-link")!;
  key(link,"keydown"," ");
  expect(link.dataset.carbonPressState).toBeUndefined();
  key(link,"keydown","Enter");
  expect(link.dataset.carbonPressState).toBeDefined();
 });
 it("provides immediate fixed feedback in quiet/reduced motion without measuring pointer geometry",()=>{
  render(true);
  const control=button("native-button");
  const measure=vi.spyOn(control,"getBoundingClientRect");
  gesture(control);
  expect(control.dataset.carbonPressState).toBe("quiet");
  expect(control.style.getPropertyValue("--carbon-press-x")).toBe("");
  expect(measure).not.toHaveBeenCalled();
  gesture(control,"pointerup");
  expect(control.dataset.carbonPressState).toBeUndefined();
 });
 it("honors system reduce and forced-color preference even without a quiet override",()=>{
  render();
  const control=button("native-button");
  const measure=vi.spyOn(control,"getBoundingClientRect");
  for(const preference of ["(prefers-reduced-motion: reduce)","(forced-colors: active)"]){
   const media=vi.spyOn(window,"matchMedia").mockImplementation(query=>({matches:query===preference,media:query} as MediaQueryList));
   gesture(control);
   expect(control.dataset.carbonPressState).toBe("quiet");
   gesture(control,"pointerup");
   expect(control.dataset.carbonPressState).toBeUndefined();
   media.mockRestore();
  }
  expect(measure).not.toHaveBeenCalled();
 });
 it("blocks press decoration on destructive, disabled, opted-out and cross-root controls",()=>{
  render();
  const control=button("native-button"),theme=control.closest<HTMLElement>(".hyfe-carbon")!;
  expect(findCarbonPressControl(control,theme)).toBe(control);
  expect(findCarbonPressControl(control,theme.parentElement!)).toBeNull();
  for(const id of ["danger","disabled","aria-disabled","off","incident"]){
   const element=button(id);
   expect(findCarbonPressControl(element,theme)).toBeNull();
   gesture(element);
   expect(element.dataset.carbonPressState).toBeUndefined();
  }
  expect(isNonPositivePressIntent("withdraw_submission")).toBe(true);
  expect(isNonPositivePressIntent("reported_delivered")).toBe(false);
 });
});
