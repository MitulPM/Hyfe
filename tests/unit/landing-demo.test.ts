// @vitest-environment happy-dom
import { afterEach, expect, test } from "vitest";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { LandingDemo } from "../../app/components/landing-demo";

(globalThis as typeof globalThis & {IS_REACT_ACT_ENVIRONMENT:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
const node=document.createElement("div");document.body.append(node);
const root=createRoot(node);
afterEach(()=>act(()=>root.unmount()));
function click(label:string){const button=Array.from(node.querySelectorAll("button")).find(b=>b.textContent?.trim()===label);expect(button, label).toBeDefined();act(()=>button!.click());}
test("example journey requires previous steps, supports replay and never claims a real submission",()=>{act(()=>root.render(createElement(LandingDemo)));click("Submit");expect(node.querySelector<HTMLButtonElement>(".hx-demo-primary")?.disabled).toBe(true);click("Discover");click("Register in example");expect(node.textContent).toContain("Your proposed team");click("Create example team");expect(node.textContent).toContain("Example evidence attached");click("Submit example project");expect(node.textContent).toContain("Awaiting review");expect(node.textContent).toContain("No score is generated");click("Reset");expect(node.textContent).toContain("Registration open");expect(node.textContent).toContain("no live data");});
