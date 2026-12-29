// @vitest-environment happy-dom
import {afterEach,describe,expect,it} from "vitest";
import {act,createElement} from "react";
import {createRoot,type Root} from "react-dom/client";
import {createMemoryRouter,RouterProvider} from "react-router";
import SubmissionDetail from "../../app/routes/submissions.$submissionId";
import EventJudging from "../../app/routes/event-judging";
(globalThis as typeof globalThis&{IS_REACT_ACT_ENVIRONMENT:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
let root:Root|undefined,host:HTMLDivElement|undefined;
const now=Date.parse("2030-03-09T00:00:00Z");
const button=(value:string)=>host!.querySelector<HTMLButtonElement>('button[value="'+value+'"]')!;
const input=(name:string)=>host!.querySelector<HTMLInputElement>('input[name="'+name+'"]')!;
async function change(control:HTMLInputElement,value:string){await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")!.set!.call(control,value);control.dispatchEvent(new Event("input",{bubbles:true}));});}
async function mount(Component:()=>React.ReactNode,loader:()=>unknown){
 host=document.createElement("div");document.body.append(host);root=createRoot(host);
 const router=createMemoryRouter([{path:"/test",Component,loader}],{initialEntries:["/test"]});
 await act(async()=>root!.render(createElement(RouterProvider,{router})));return router;
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());host?.remove();root=undefined;host=undefined;});
describe("execution revision-bound editing",()=>{
 it("cannot submit dirty edits or silently move their expected revision on revalidation",async()=>{
  let submission={id:"p",event_id:"e",title:"Stored",description:"Saved",repo_url:"https://example.test",demo_url:"",status:"draft",version:3,events:{title:"Event",submission_deadline:"2030-03-10T00:00:00Z",timezone:"UTC"}};
  const router=await mount(SubmissionDetail,()=>({submission,now,mayEdit:true,history:[],historyPage:1,historyNext:false,historyError:false,mode:"participant",owner:false}));
  expect(button("submit").disabled).toBe(false);
  await change(input("title"),"Local edit");
  expect(button("submit").disabled).toBe(true);
  submission={...submission,version:4,title:"Other teammate"};
  await act(async()=>router.revalidate());
  expect(input("title").value).toBe("Local edit");expect(input("version").value).toBe("3");expect(button("save").disabled).toBe(true);expect(button("submit").disabled).toBe(true);
  await act(async()=>Array.from(host!.querySelectorAll("button")).find(b=>b.textContent?.includes("Discard local edits"))!.click());
  expect(input("title").value).toBe("Other teammate");expect(input("version").value).toBe("4");expect(button("submit").disabled).toBe(false);
  router.dispose();
 });
 it("pins judge request key and project/rubric versions until changed scores are reviewed explicitly",async()=>{
  let project={id:"p",title:"Project",description:"",repo_url:null,demo_url:null,version:3,assessed:0,my_scores:null};
  let key="original";
  const router=await mount(EventJudging,()=>({event:{id:"e",title:"Event",submission_deadline:"2030-03-08T00:00:00Z"},owner:false,assignment:{status:"accepted"},workspace:{rubric:{version:2,criteria:[{title:"Impact",weight_bps:10000}]},assignments:[],projects:[project],rubric_locked:true,published_version:0},keys:{p:key},now,error:false}));
  await change(input("score"),"75");
  key="replacement";project={...project,version:4};
  await act(async()=>router.revalidate());
  expect(input("score").value).toBe("75");expect(input("submission_version").value).toBe("3");expect(input("key").value).toBe("original");
  expect(Array.from(host!.querySelectorAll("button")).find(b=>b.textContent==="Submit complete assessment")!.disabled).toBe(true);
  router.dispose();
 });
});
