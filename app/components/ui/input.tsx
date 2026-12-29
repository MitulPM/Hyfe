import * as React from "react";
import { cn } from "../../lib/utils";
import {useFieldAssociation} from "./field";
import "./carbon-primitives.css";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, type, ...props }, ref) => {
	const association=useFieldAssociation(props);
	return (
		<input
			type={type}
			className={cn(
				"carbon-input flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
				className
			)}
			ref={ref}
			{...association}
		/>
	);
});
Input.displayName = "Input";

export type LabelProps = React.LabelHTMLAttributes<HTMLLabelElement>;

const Label = React.forwardRef<HTMLLabelElement, LabelProps>(({ className, ...props }, ref) => (
	<label
		ref={ref}
		className={cn("carbon-label text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70", className)}
		{...props}
	/>
));
Label.displayName = "Label";

export type TextareaProps=React.TextareaHTMLAttributes<HTMLTextAreaElement>;
const Textarea=React.forwardRef<HTMLTextAreaElement,TextareaProps>(({className,...props},ref)=>{
 const association=useFieldAssociation(props);
 return <textarea ref={ref} {...association} className={cn("carbon-input carbon-textarea",className)}/>;
});
Textarea.displayName="Textarea";
export type SelectProps=React.SelectHTMLAttributes<HTMLSelectElement>;
const Select=React.forwardRef<HTMLSelectElement,SelectProps>(({className,...props},ref)=>{
 const association=useFieldAssociation(props);
 return <select ref={ref} {...association} className={cn("carbon-input carbon-select",className)}/>;
});
Select.displayName="Select";
export { Input, Label, Textarea, Select };
