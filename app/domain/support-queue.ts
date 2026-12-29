import {z} from "zod";

export const supportCategories={event:"Event or team issue",safety:"Safety or abuse",access:"Account or access",privacy:"Privacy or data request",other:"Something else"} as const;
export const supportPageSize=15;
const category=z.enum(["event","safety","access","privacy","other"]);
const cursor=z.object({at:z.iso.datetime({offset:true}),id:z.string().uuid()});
export type SupportCursor=z.infer<typeof cursor>;
export type SupportFilters={category:keyof typeof supportCategories|"all";state:"open"|"resolved";mine:SupportCursor|null;queue:SupportCursor|null};
function readCursor(params:URLSearchParams,prefix:string){const result=cursor.safeParse({at:params.get(prefix+"At"),id:params.get(prefix+"Id")});return result.success?result.data:null;}
export function supportFilters(params:URLSearchParams,operator:boolean):SupportFilters{
 const selected=category.safeParse(params.get("queueCategory"));
 return {category:operator&&selected.success?selected.data:"all",state:operator&&params.get("queueState")==="resolved"?"resolved":"open",mine:readCursor(params,"mine"),queue:operator?readCursor(params,"queue"):null};
}
export function supportHref(filters:SupportFilters,patch:Partial<SupportFilters>={},anchor?:"requests"|"operator-queue"){
 const f={...filters,...patch},q=new URLSearchParams();
 if(f.category!=="all")q.set("queueCategory",f.category);if(f.state!=="open")q.set("queueState",f.state);
 for(const key of ["mine","queue"] as const){const c=f[key];if(c){q.set(key+"At",c.at);q.set(key+"Id",c.id);}}
 return "/support"+(q.size?"?"+q:"")+(anchor?"#"+anchor:"");
}
/** Strictly validated composite keyset cursor; equal timestamps use UUID order.
 * Only these validated values can enter a PostgREST filter expression. */
export function supportCursorFilter(c:SupportCursor|null,ascending:boolean){
 const validated=cursor.safeParse(c);if(!validated.success)return null;const {at,id}=validated.data,op=ascending?"gt":"lt";
 return `created_at.${op}.${at},and(created_at.eq.${at},id.${op}.${id})`;
}
export function supportPage<T extends {id:string;created_at:string}>(rows:T[]){
 const items=rows.slice(0,supportPageSize),last=items.at(-1);return {items,next:rows.length>supportPageSize&&last?{at:last.created_at,id:last.id}:null};
}
