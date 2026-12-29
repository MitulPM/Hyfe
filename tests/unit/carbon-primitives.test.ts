import {describe,expect,it} from "vitest";
import {createElement as h} from "react";
import {renderToStaticMarkup as render} from "react-dom/server";
import {Field,FieldControl,FieldGroup,FormSection,ErrorSummary} from "../../app/components/ui/field";
import {Input,Textarea,Select,Label} from "../../app/components/ui/input";
import {Receipt,Status,EmptyState,InlineError,PendingRegion} from "../../app/components/ui/feedback";
import {CountValue,MoneyValue,DateTimeValue,DurationValue,ProgressValue} from "../../app/components/ui/values";
import {Dialog,DialogContent,OverlayPortalProvider} from "../../app/components/ui/overlay";

describe("Carbon Glass native primitive contracts",()=>{
 it("preserves legacy input and label props, with native form names and default value",()=>{
  const html=render(h("form",{method:"post"},h(Label,{htmlFor:"legacy"},"Legacy field"),h(Input,{id:"legacy",name:"display_name",type:"email",defaultValue:"sample@example.test",required:true})));
  expect(html).toContain('for="legacy"');expect(html).toContain('id="legacy"');expect(html).toContain('name="display_name"');expect(html).toContain('type="email"');expect(html).toContain('value="sample@example.test"');expect(html).toContain('required=""');
 });
 it("binds error/help and existing description to one actual native control",()=>{
  const html=render(h(Field,{id:"project",label:"Project title",help:"Required field",error:"Enter title",required:true,children:h(Input,{id:"wrong",name:"title","aria-describedby":"extra",defaultValue:"Draft"})}));
  expect(html).toContain('for="project"');expect(html).toContain('id="project"');expect(html).not.toContain('id="wrong"');expect(html).toContain('aria-describedby="project-help project-error extra"');expect(html).toContain('aria-invalid="true"');expect(html).toContain('required=""');expect(html).toContain('value="Draft"');
 });
 it("enforces an explicit Field association for a slotted native control",()=>{
  const html=render(h(Field,{id:"consent",label:"Allow contact",error:"Confirm choice",children:h(FieldControl,{children:h("input",{id:"wrong",type:"checkbox",name:"contact","aria-describedby":"privacy-basis"})})}));
  expect(html).toContain('for="consent"');expect(html).toContain('id="consent"');expect(html).not.toContain('id="wrong"');expect(html).toContain('aria-describedby="consent-error privacy-basis"');expect(html).toContain('aria-invalid="true"');
 });
 it("keeps native textarea/select values and does not add nested forms",()=>{
  const html=render(h("form",{method:"post"},h(FormSection,{title:"Event draft"},h(Field,{id:"notes",label:"Notes",children:h(Textarea,{name:"notes",defaultValue:"Existing draft",maxLength:200})}),h(Field,{id:"zone",label:"Zone",children:h(Select,{name:"zone",defaultValue:"UTC"},h("option",{value:"UTC"},"UTC"))})),h(FieldGroup,{legend:"Consent",children:h("input",{type:"checkbox",name:"consent"})})));
  expect((html.match(/<form\b/g)??[])).toHaveLength(1);expect(html).toContain('name="notes"');expect(html).toContain('Existing draft');expect(html).toContain('name="zone"');expect(html).toContain('selected=""');expect(html).toContain('<legend');
 });
 it("error summary anchors to exact fields and an empty summary renders nothing",()=>{
  expect(render(h(ErrorSummary,{issues:[]}))).toBe("");const html=render(h(ErrorSummary,{issues:[{fieldId:"title",message:"Enter title"}]}));expect(html).toContain('role="alert"');expect(html).toContain('href="#title"');
 });
 it("confirmed receipt, errors, status and pending never invent success",()=>{
  expect(render(h(Receipt,{receipt:null}))).toBe("");const receipt=render(h(Receipt,{receipt:{state:"confirmed",result:"Draft saved",target:"Project A",version:3}}));expect(receipt).toContain('role="status"');expect(receipt).toContain('Project A · Version 3');expect(render(h(Status,{kind:"warning",label:"Access pending"}))).not.toContain('role="status"');expect(render(h(InlineError,{title:"Unavailable"}))).toContain('role="alert"');expect(render(h(EmptyState,{kind:"schema-unavailable",title:"Unavailable",description:"Try again"}))).toContain('data-kind="schema-unavailable"');expect(render(h(PendingRegion,{pending:false,label:"Saving",children:h("p",{},"Draft")}))).not.toContain('Saving');expect(render(h(PendingRegion,{pending:true,label:"Saving",children:h("p",{},"Draft")}))).toContain('aria-busy="true"');
 });
 it("keeps zero, partial, unavailable and not-applicable distinct",()=>{
  expect(render(h(CountValue,{state:{kind:"known",value:0}}))).toContain('data-kind="known">0');expect(render(h(CountValue,{state:{kind:"partial",value:2,coverage:"2 rows of current page"}}))).toContain('Partial · 2 rows of current page');expect(render(h(CountValue,{state:{kind:"unavailable"}}))).toContain('data-kind="unavailable"');expect(render(h(CountValue,{state:{kind:"notApplicable"}}))).toContain('Not applicable');expect(render(h(CountValue,{state:{kind:"known",value:NaN}}))).toContain('data-kind="unavailable"');
 });
 it("formats exact safe-integer minor units without float rounding or currency ambiguity",()=>{
  const html=render(h(MoneyValue,{state:{kind:"known",value:{minor:9007199254740991,currency:"USD"}}}));expect(html).toContain('USD');expect(html).toContain('90,071,992,547,409.91');
 });
 it("validates named-zone exact instants, observed duration and real progress denominator",()=>{
  expect(render(h(DateTimeValue,{state:{kind:"known",value:{instant:"2026-12-29T08:00:00Z",zone:"Asia/Kolkata"}},showUtc:true}))).toContain('UTC · 2026-12-29T08:00:00.000Z');expect(render(h(DateTimeValue,{state:{kind:"known",value:{instant:"2026-12-29T08:00:00",zone:"UTC"}}}))).not.toContain('<time');
  expect(render(h(DurationValue,{state:{kind:"known",value:{milliseconds:500,sampleSize:1}}}))).toContain('500 ms');expect(render(h(DurationValue,{state:{kind:"known",value:{milliseconds:1000,sampleSize:0}}}))).toContain('Unavailable');expect(render(h(ProgressValue,{label:"Assessments",state:{kind:"known",value:{numerator:0,denominator:0}}}))).not.toContain('<progress');expect(render(h(ProgressValue,{label:"Assessments",state:{kind:"known",value:{numerator:2,denominator:4}}}))).toContain('value="2"');
 });
 it("does not create a body fallback when a private portal container is explicitly unavailable",()=>{
  expect(render(h(OverlayPortalProvider,{container:null,children:h(Dialog,{open:true},h(DialogContent,{title:"Private detail",description:"Private scope"},"Secret fixture"))}))).not.toContain('Secret fixture');
 });
});
