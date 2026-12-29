import * as React from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import * as RadixMenu from "@radix-ui/react-dropdown-menu";
import {X,Check,ChevronRight} from "lucide-react";
import {cn} from "../../lib/utils";
import "./carbon-primitives.css";

// Undefined means no provider; null means a private container is required but
// not mounted yet. Never fall back to document.body in the latter case.
const PortalContext=React.createContext<HTMLElement|null|undefined>(undefined);
export function OverlayPortalProvider({container,children}:{container:HTMLElement|null;children:React.ReactNode}){return <PortalContext.Provider value={container}>{children}</PortalContext.Provider>}
function usePortalContainer(explicit?:HTMLElement|null){
 const inherited=React.useContext(PortalContext);
 if(inherited===undefined)return explicit;
 if(inherited===null||explicit===null)return null;
 if(explicit===undefined||explicit===inherited)return inherited;
 // An explicit nested destination may narrow a private portal boundary but
 // cannot escape it (including an accidental document.body container).
 return inherited.contains(explicit)?explicit:null;
}
export const Dialog=RadixDialog.Root;
export const DialogTrigger=RadixDialog.Trigger;
export const DialogClose=RadixDialog.Close;
export const DialogTitle=RadixDialog.Title;
export const DialogDescription=RadixDialog.Description;
type DialogContentProps=Omit<React.ComponentPropsWithoutRef<typeof RadixDialog.Content>,"title">&{title:React.ReactNode;description:React.ReactNode;container?:HTMLElement|null;initialFocusRef?:React.RefObject<HTMLElement|null>;showClose?:boolean;closeLabel?:string;placement?:"dialog"|"sheet"};
/** Actual Radix focus trap/return, escape, dismissal and scroll locking. No
 * mutation or auto-close on submit; callers close only on returned receipt. */
export const DialogContent=React.forwardRef<React.ComponentRef<typeof RadixDialog.Content>,DialogContentProps>(({title,description,container,initialFocusRef,showClose=true,closeLabel="Close",placement="dialog",className,children,onOpenAutoFocus,...props},ref)=>{
 const portal=usePortalContainer(container);
 if(portal===null)return null;
 return <RadixDialog.Portal container={portal}><RadixDialog.Overlay className="carbon-overlay"/><RadixDialog.Content {...props} ref={ref} className={cn("carbon-dialog",className)} data-placement={placement} onOpenAutoFocus={event=>{onOpenAutoFocus?.(event);if(!event.defaultPrevented&&initialFocusRef?.current){event.preventDefault();initialFocusRef.current.focus();}}}>
 <header className="carbon-dialog-header"><div><RadixDialog.Title className="carbon-dialog-title">{title}</RadixDialog.Title><RadixDialog.Description className="carbon-dialog-description">{description}</RadixDialog.Description></div>{showClose&&<RadixDialog.Close type="button" className="carbon-overlay-close" aria-label={closeLabel}><X size={20} aria-hidden="true"/></RadixDialog.Close>}</header><div className="carbon-dialog-body">{children}</div>
 </RadixDialog.Content></RadixDialog.Portal>;
});
DialogContent.displayName="DialogContent";
export const Sheet=RadixDialog.Root;
export const SheetTrigger=RadixDialog.Trigger;
export const SheetClose=RadixDialog.Close;
export const SheetContent=React.forwardRef<React.ComponentRef<typeof RadixDialog.Content>,Omit<DialogContentProps,"placement">>((props,ref)=><DialogContent {...props} placement="sheet" ref={ref}/>);
SheetContent.displayName="SheetContent";
export function DialogActions({className,...props}:React.HTMLAttributes<HTMLDivElement>){return <div {...props} className={cn("carbon-dialog-actions",className)}/>}

export const DropdownMenu=RadixMenu.Root;
export const DropdownMenuTrigger=RadixMenu.Trigger;
export const DropdownMenuGroup=RadixMenu.Group;
export const DropdownMenuRadioGroup=RadixMenu.RadioGroup;
export const DropdownMenuSub=RadixMenu.Sub;
type MenuContentProps=React.ComponentPropsWithoutRef<typeof RadixMenu.Content>&{container?:HTMLElement|null};
export const DropdownMenuContent=React.forwardRef<React.ComponentRef<typeof RadixMenu.Content>,MenuContentProps>(({container,className,sideOffset=6,...props},ref)=>{
 const portal=usePortalContainer(container);if(portal===null)return null;
 return <RadixMenu.Portal container={portal}><RadixMenu.Content ref={ref} {...props} sideOffset={sideOffset} className={cn("carbon-menu",className)}/></RadixMenu.Portal>;
});
DropdownMenuContent.displayName="DropdownMenuContent";
export const DropdownMenuItem=React.forwardRef<React.ComponentRef<typeof RadixMenu.Item>,React.ComponentPropsWithoutRef<typeof RadixMenu.Item>>(({className,...props},ref)=><RadixMenu.Item {...props} ref={ref} className={cn("carbon-menu-item",className)}/>);
DropdownMenuItem.displayName="DropdownMenuItem";
export const DropdownMenuLabel=React.forwardRef<React.ComponentRef<typeof RadixMenu.Label>,React.ComponentPropsWithoutRef<typeof RadixMenu.Label>>(({className,...props},ref)=><RadixMenu.Label {...props} ref={ref} className={cn("carbon-menu-label",className)}/>);
DropdownMenuLabel.displayName="DropdownMenuLabel";
export const DropdownMenuSeparator=React.forwardRef<React.ComponentRef<typeof RadixMenu.Separator>,React.ComponentPropsWithoutRef<typeof RadixMenu.Separator>>(({className,...props},ref)=><RadixMenu.Separator {...props} ref={ref} className={cn("carbon-menu-separator",className)}/>);
DropdownMenuSeparator.displayName="DropdownMenuSeparator";
export const DropdownMenuCheckboxItem=React.forwardRef<React.ComponentRef<typeof RadixMenu.CheckboxItem>,React.ComponentPropsWithoutRef<typeof RadixMenu.CheckboxItem>>(({className,children,...props},ref)=><RadixMenu.CheckboxItem {...props} ref={ref} className={cn("carbon-menu-item carbon-menu-option",className)}><span className="carbon-menu-indicator"><RadixMenu.ItemIndicator><Check size={16} aria-hidden="true"/></RadixMenu.ItemIndicator></span>{children}</RadixMenu.CheckboxItem>);
DropdownMenuCheckboxItem.displayName="DropdownMenuCheckboxItem";
export const DropdownMenuRadioItem=React.forwardRef<React.ComponentRef<typeof RadixMenu.RadioItem>,React.ComponentPropsWithoutRef<typeof RadixMenu.RadioItem>>(({className,children,...props},ref)=><RadixMenu.RadioItem {...props} ref={ref} className={cn("carbon-menu-item carbon-menu-option",className)}><span className="carbon-menu-indicator"><RadixMenu.ItemIndicator><Check size={16} aria-hidden="true"/></RadixMenu.ItemIndicator></span>{children}</RadixMenu.RadioItem>);
DropdownMenuRadioItem.displayName="DropdownMenuRadioItem";
export const DropdownMenuSubTrigger=React.forwardRef<React.ComponentRef<typeof RadixMenu.SubTrigger>,React.ComponentPropsWithoutRef<typeof RadixMenu.SubTrigger>>(({className,children,...props},ref)=><RadixMenu.SubTrigger {...props} ref={ref} className={cn("carbon-menu-item carbon-menu-subtrigger",className)}>{children}<ChevronRight size={16} aria-hidden="true"/></RadixMenu.SubTrigger>);
DropdownMenuSubTrigger.displayName="DropdownMenuSubTrigger";
export const DropdownMenuSubContent=React.forwardRef<React.ComponentRef<typeof RadixMenu.SubContent>,React.ComponentPropsWithoutRef<typeof RadixMenu.SubContent>>(({className,...props},ref)=><RadixMenu.SubContent {...props} ref={ref} className={cn("carbon-menu",className)}/>);
DropdownMenuSubContent.displayName="DropdownMenuSubContent";
