import {useEffect,useRef} from "react";
/** Keep a single mounted form through route transitions. Only reset after
 * this form's own submission receives a new authoritative receipt/revision.
 * A failed submission or unrelated revalidation retains the user's draft. */
export function useReceiptForm(receipt:string|number|undefined,error?:string|null){
 const ref=useRef<HTMLFormElement>(null),submitted=useRef<{receipt:string|number|undefined}|null>(null);
 useEffect(()=>{
  if(error){submitted.current=null;return;}
  if(submitted.current&&submitted.current.receipt!==receipt){
   ref.current?.reset();submitted.current=null;
  }
 },[receipt,error]);
 return {ref,onSubmit:()=>{submitted.current={receipt};}};
}
