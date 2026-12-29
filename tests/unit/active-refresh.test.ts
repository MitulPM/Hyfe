// @vitest-environment happy-dom
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {act,createElement} from "react";
import {createRoot,type Root} from "react-dom/client";

const router=vi.hoisted(()=>({navigation:"idle",revalidation:"idle",revalidate:vi.fn()}));
vi.mock("react-router",()=>({
 useNavigation:()=>({state:router.navigation}),
 useRevalidator:()=>({state:router.revalidation,revalidate:router.revalidate})
}));
import {useActiveRefresh} from "../../app/components/use-active-refresh";
(globalThis as typeof globalThis&{IS_REACT_ACT_ENVIRONMENT:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
function Draft(){
 useActiveRefresh(true,30000);
 return createElement("form",null,createElement("input",{defaultValue:"Original draft"}));
}
let element:HTMLDivElement,root:Root;
beforeEach(()=>{
 router.navigation="idle";router.revalidation="idle";router.revalidate.mockClear();
 vi.useFakeTimers({toFake:["setInterval","clearInterval","performance"]});
 element=document.createElement("div");document.body.append(element);root=createRoot(element);
 act(()=>root.render(createElement(Draft)));
});
afterEach(()=>{
 act(()=>root.unmount());element.remove();vi.useRealTimers();
});
it("revalidation uses latest router state, protects unsaved text, and stops after unmount",()=>{
 const input=element.querySelector("input")!;
 input.value="Unsaved text";
 act(()=>window.dispatchEvent(new Event("focus")));
 expect(router.revalidate).not.toHaveBeenCalled();
 input.value=input.defaultValue;
 act(()=>window.dispatchEvent(new Event("focus")));
 expect(router.revalidate).toHaveBeenCalledTimes(1);
 act(()=>vi.advanceTimersByTime(5000));
 router.navigation="loading";
 act(()=>root.render(createElement(Draft)));
 act(()=>window.dispatchEvent(new Event("focus")));
 expect(router.revalidate).toHaveBeenCalledTimes(1);
 router.navigation="idle";
 act(()=>root.render(createElement(Draft)));
 act(()=>window.dispatchEvent(new Event("focus")));
 expect(router.revalidate).toHaveBeenCalledTimes(2);
 element.remove();
 act(()=>root.unmount());
 act(()=>vi.advanceTimersByTime(30000));
 expect(router.revalidate).toHaveBeenCalledTimes(2);
});
