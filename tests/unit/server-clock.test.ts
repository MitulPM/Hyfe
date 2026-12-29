// @vitest-environment happy-dom
import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {act,createElement} from "react";
import {createRoot,hydrateRoot,type Root} from "react-dom/client";
import {renderToString} from "react-dom/server";
import {elapsedServerClock,eventClockBoundaries,nextClockDelay,useServerClock} from "../../app/components/use-server-clock";

(globalThis as typeof globalThis&{IS_REACT_ACT_ENVIRONMENT:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
function Clock({now,deadline}:{now:number;deadline:number}){
 const current=useServerClock(now,[deadline]);
 return createElement("span",null,current<=deadline?"Open":"Closed");
}
let container:HTMLDivElement,root:Root|undefined;
beforeEach(()=>{
 vi.useFakeTimers({toFake:["setTimeout","clearTimeout","performance"]});
 container=document.createElement("div");
 document.body.append(container);
});
afterEach(()=>{
 if(root)act(()=>root!.unmount());
 root=undefined;container.remove();vi.useRealTimers();
});
describe("server presentation clock",()=>{
 it("uses the loader time for SSR and hydration even when the client wall clock differs",()=>{
  const node=createElement(Clock,{now:1000,deadline:1010});
  container.innerHTML=renderToString(node);
  expect(container.textContent).toBe("Open");
  const recoverable=vi.fn();
  act(()=>{root=hydrateRoot(container,node,{onRecoverableError:recoverable})});
  expect(container.textContent).toBe("Open");
  expect(recoverable).not.toHaveBeenCalled();
  act(()=>vi.advanceTimersByTime(10));
  expect(container.textContent).toBe("Open");
  act(()=>vi.advanceTimersByTime(1));
  expect(container.textContent).toBe("Closed");
 });
 it("uses a refreshed server snapshot immediately and cleans up obsolete timers",()=>{
  root=createRoot(container);
  act(()=>root!.render(createElement(Clock,{now:1000,deadline:1010})));
  expect(container.textContent).toBe("Open");
  act(()=>root!.render(createElement(Clock,{now:2000,deadline:1010})));
  expect(container.textContent).toBe("Closed");
  act(()=>vi.advanceTimersByTime(50));
  expect(container.textContent).toBe("Closed");
 });
 it("schedules a bounded tick without background polling after the last deadline",()=>{
  expect(nextClockDelay(1000,[1010])).toBe(11);
  expect(nextClockDelay(1000,[40001])).toBe(30000);
  expect(nextClockDelay(1011,[1010])).toBeNull();
  expect(nextClockDelay(1000,[])).toBeNull();
  expect(nextClockDelay(1000,undefined)).toBe(30000);
  expect(elapsedServerClock(1000,10.9)).toBe(1010);
  expect(elapsedServerClock(1000,-100)).toBe(1000);
 });
 it("uses every relevant event boundary without creating an artificial date",()=>{
  expect(eventClockBoundaries([{starts_at:"2030-01-01T12:00:00Z",ends_at:null}])).toEqual([undefined,undefined,"2030-01-01T12:00:00Z",undefined,null]);
 });
});
