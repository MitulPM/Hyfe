import * as React from "react";
import {Slot} from "@radix-ui/react-slot";
import {cn} from "../../lib/utils";
import "./carbon-primitives.css";

type ControlAssociation={id:string;describedBy?:string;invalid:boolean;required?:boolean};
const FieldContext=React.createContext<ControlAssociation|null>(null);
type Associable={id?:string;"aria-describedby"?:string;"aria-invalid"?:React.AriaAttributes["aria-invalid"];required?:boolean};
/** Field owns its label/control identity; preserve other supplied description IDs. */
export function useFieldAssociation<T extends Associable>(props:T):T{
 const field=React.useContext(FieldContext);
 if(!field)return props;
 const describedBy=[...new Set([...(field.describedBy??"").split(/\s+/),...(props["aria-describedby"]??"").split(/\s+/)].filter(Boolean))].join(" ");
 return {...props,id:field.id,"aria-describedby":describedBy||undefined,"aria-invalid":field.invalid?true:props["aria-invalid"],required:field.required??props.required};
}
type FieldProps=Omit<React.HTMLAttributes<HTMLDivElement>,"id"|"children">&{id?:string;label:React.ReactNode;help?:React.ReactNode;error?:React.ReactNode;required?:boolean;optional?:boolean;children:React.ReactNode};
/** Use one Field per native input. Input, Textarea, Select consume the context;
 * FieldControl is the explicit adapter for another single native control. */
export function Field({id,label,help,error,required,optional=false,children,className,...props}:FieldProps){
 const generated=React.useId(),controlId=id??`field-${generated}`,helpId=`${controlId}-help`,errorId=`${controlId}-error`;
 const describedBy=[help?helpId:null,error?errorId:null].filter(Boolean).join(" ")||undefined;
 return <div {...props} className={cn("carbon-field",className)} data-invalid={error?"true":undefined}>
  <div className="carbon-label-line"><label className="carbon-label" htmlFor={controlId}>{label}</label>{required?<span aria-hidden="true" className="carbon-required">*</span>:optional?<span aria-hidden="true" className="carbon-optional">Optional</span>:null}</div>
  {help&&<div className="carbon-field-help" id={helpId}>{help}</div>}
  <FieldContext.Provider value={{id:controlId,describedBy,invalid:!!error,required}}>{children}</FieldContext.Provider>
  {error&&<div className="carbon-field-error" id={errorId}>{error}</div>}
 </div>;
}
export function FieldControl({children,...props}:React.ComponentProps<typeof Slot>&Associable){
 const child=React.isValidElement<Associable>(children)?children:null;
 const raw={...props,...child?.props};
 const association=useFieldAssociation({id:raw.id,"aria-describedby":raw["aria-describedby"],"aria-invalid":raw["aria-invalid"],required:raw.required});
 // Slot normally gives child props precedence. Clone only the associated
 // native control so an accidental mismatched id cannot sever the label.
 return child?<Slot {...props}>{React.cloneElement(child,association)}</Slot>:null;
}
type FieldGroupProps=Omit<React.FieldsetHTMLAttributes<HTMLFieldSetElement>,"children">&{legend:React.ReactNode;help?:React.ReactNode;children:React.ReactNode};
/** Radio/checkbox groups remain actual native fieldsets. */
export function FieldGroup({legend,help,children,className,...props}:FieldGroupProps){
 const id=React.useId(),described=[props["aria-describedby"],help?id:null].filter(Boolean).join(" ")||undefined;
 return <fieldset {...props} aria-describedby={described} className={cn("carbon-field-group",className)}><legend className="carbon-label">{legend}</legend>{help&&<p id={id} className="carbon-field-help">{help}</p>}{children}</fieldset>;
}
type FormSectionProps=Omit<React.HTMLAttributes<HTMLElement>,"title">&{title:React.ReactNode;description?:React.ReactNode};
/** Form layout only, never creates or submits a second native form. */
export function FormSection({title,description,children,className,...props}:FormSectionProps){const id=React.useId();return <section {...props} aria-labelledby={id} className={cn("carbon-form-section",className)}><header><h2 id={id}>{title}</h2>{description&&<p className="carbon-field-help">{description}</p>}</header>{children}</section>}
export function FormActions({className,...props}:React.HTMLAttributes<HTMLDivElement>){return <div {...props} className={cn("carbon-form-actions",className)}/>}
export type FieldIssue={fieldId:string;message:string};
/** Pass focusToken only for a returned validation attempt, not each keystroke. */
export function ErrorSummary({issues,title="Review these fields",focusToken,className}:{issues:readonly FieldIssue[];title?:string;focusToken?:string|number;className?:string}){
 const ref=React.useRef<HTMLDivElement>(null),hasIssues=issues.length>0;
 React.useEffect(()=>{if(focusToken!==undefined&&hasIssues)ref.current?.focus();},[focusToken,hasIssues]);
 if(!hasIssues)return null;
 return <div className={cn("carbon-error-summary",className)} tabIndex={-1} ref={ref} role="alert"><strong>{title}</strong><ul>{issues.map(({fieldId,message},index)=><li key={`${fieldId}-${index}`}><a href={`#${encodeURIComponent(fieldId)}`}>{message}</a></li>)}</ul></div>;
}
/** Caller-owned local dirty state only; savedLabel must be a returned basis. */
export function DraftIndicator({dirty,savedLabel}:{dirty:boolean;savedLabel?:string}){return dirty?<span className="carbon-draft" role="status">Unsaved changes</span>:savedLabel?<span className="carbon-draft" data-saved="true">{savedLabel}</span>:null;}
