import type {Ref} from "react";
import { Form, useNavigation, type FormProps } from "react-router";
/** Preserve native progressive enhancement before hydration; afterwards use
 * route data requests, explicit pending feedback and a submit replay guard. */
export function RouteForm({onSubmit,...props}:FormProps&{ref?:Ref<HTMLFormElement>}){
 const nav=useNavigation();const pending=nav.state!=="idle"&&nav.formMethod?.toUpperCase()==="POST";
 return <Form {...props} aria-busy={pending} onSubmit={event=>{if(pending){event.preventDefault();return;}onSubmit?.(event);}}/>;
}
