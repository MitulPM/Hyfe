import {z} from "zod";
export const uuid=z.string().uuid();
export const currency=z.enum(["INR","USD","EUR","GBP"]);
export const version=z.coerce.number().int().min(1);
export const amount=z.string().regex(/^\d{1,10}(\.\d{1,2})?$/).transform(value=>{const [whole,fraction=""]=value.split(".");return Number(whole)*100+Number(fraction.padEnd(2,"0"))}).pipe(z.number().int().min(0).max(1000000000000));
export const note=z.string().trim().min(1).max(1000);
export const key=z.object({request_key:uuid});
export const states=z.enum(["pending","in_discussion","accepted","declined","withdrawn"]);
export type Status=z.infer<typeof states>;
export type Package={id:string,event_id:string,name:string,description:string,indicative_amount_minor:number,currency:string,active:boolean,version:number};
export type Interest={id:string,event_id:string,event_title:string,event_slug:string,event_cancelled:boolean,package_id:string,package_snapshot:Package,counterpart_name:string,status:Status,version:number,created_at:string,updated_at:string};
export type Opportunity={id:string,title:string,slug:string,city:string|null,mode:string,starts_at:string,ends_at:string,timezone:string,package_count:number};
export type Total={currency:string,planned_minor:number,spent_minor:number,entry_count:number};
export type Entry={id:string,interest_id:string|null,kind:"planned"|"spent",amount_minor:number,currency:string,description:string,created_at:string};
export type Room={interest:Interest,direction:"organizer"|"sponsor",can_contact:boolean,can_decide:boolean,history:{version:number,from_status:Status|null,to_status:Status,reason:string,recorded_at:string,actor:"organizer"|"sponsor"}[],messages:{id:string,body:string,created_at:string,sender:"organizer"|"sponsor"}[]};
export type OrganizerView={event:{id:string,title:string,slug:string,published_at:string|null,cancelled_at:string|null,judging_enabled:boolean,ends_at:string|null},enabled:boolean,packages:Package[],interests:Interest[],totals:Total[],entries:Entry[]};
export type Report={interest:Interest,published_outcome:null|{kind:"judged"|"unjudged",version:number,published_at:string,registrations:number|null,teams:number|null,submitted_projects:number|null},totals:Total[],entries:Entry[]};
export const formatMinor=(value:number,code:string)=>new Intl.NumberFormat(undefined,{style:"currency",currency:code}).format(value/100);
export const labelStatus=(status:Status)=>({pending:"Pending",in_discussion:"In discussion",accepted:"Accepted",declined:"Declined",withdrawn:"Withdrawn"})[status];
export const roomLink=(id:string,event?:string)=>event?`/organize/events/${event}/sponsorship/${id}`:`/sponsor/interests/${id}`;
export const afterCursor=(items:{id:string}[],size=25)=>items.length>size?items[size-1].id:null;
export const publicPackageSchema=z.object({id:uuid,event_id:uuid,name:z.string().min(1).max(120),description:z.string().min(1).max(2000),indicative_amount_minor:z.number().int().min(0).max(1000000000000),currency,active:z.literal(true),version:z.number().int().positive()});
export function publicPackages(input:unknown,eventId:string){const parsed=z.array(publicPackageSchema).max(100).safeParse(input);return parsed.success?parsed.data.filter(p=>p.event_id===eventId):[];}
export const deliverableStatus=z.enum(["planned","reported_delivered","cancelled"]);
export type DeliverableStatus=z.infer<typeof deliverableStatus>;
export type Deliverable={id:string;title:string;description:string;due_on:string|null;status:DeliverableStatus;version:number;created_at:string;updated_at:string;history:{version:number;status:DeliverableStatus;note:string;recorded_at:string}[]};
export type Deliverables={can_manage:boolean;items:Deliverable[]};
export const labelDeliverable=(s:DeliverableStatus)=>({planned:"Planned",reported_delivered:"Reported delivered",cancelled:"Cancelled"})[s];
export const queueViews=z.enum(["all","review","accepted","closed"]);
export type QueueView=z.infer<typeof queueViews>;
export type Queue={items:Interest[];counts:{all_count:number;review_count:number;accepted_count:number;closed_count:number}};
export type PackageInterests=Record<string,{interest_id:string;status:Status}>;
export function queueView(search:URLSearchParams):QueueView{const v=queueViews.safeParse(search.get("view"));return v.success?v.data:"all";}
export type PageCursor={before:string;beforeId:string};
export function pageCursor(search:URLSearchParams,prefix:string):PageCursor|null{
 const before=z.iso.datetime({offset:true}).safeParse(search.get(prefix+"_before")),id=uuid.safeParse(search.get(prefix+"_id"));
 return before.success&&id.success?{before:before.data,beforeId:id.data}:null;
}
export function cursorQuery(cursor:PageCursor|null){return {p_before:cursor?.before??null,p_before_id:cursor?.beforeId??null};}
export function nextCursor<T extends {id:string}>(rows:T[],timestamp:(r:T)=>string,size=25):PageCursor|null{
 return rows.length>size?{before:timestamp(rows[size-1]),beforeId:rows[size-1].id}:null;
}
export function pagerHref(search:URLSearchParams,prefix:string,cursor:PageCursor|null,view?:QueueView){const out=new URLSearchParams(search);out.delete(prefix+"_before");out.delete(prefix+"_id");if(cursor){out.set(prefix+"_before",cursor.before);out.set(prefix+"_id",cursor.beforeId);}if(view)out.set("view",view);const str=out.toString();return str?"?"+str:"?";}
export function queueFor(items:Interest[],view:QueueView,cursor:PageCursor|null):Queue{
 const counts={all_count:items.length,review_count:items.filter(i=>i.status==="pending"||i.status==="in_discussion").length,accepted_count:items.filter(i=>i.status==="accepted").length,closed_count:items.filter(i=>i.status==="declined"||i.status==="withdrawn").length};
 const visible=items.filter(i=>view==="all"||view==="review"&&(i.status==="pending"||i.status==="in_discussion")||view==="accepted"&&i.status==="accepted"||view==="closed"&&(i.status==="declined"||i.status==="withdrawn"));
 return {counts,items:visible.filter(i=>!cursor||i.updated_at<cursor.before||i.updated_at===cursor.before&&i.id<cursor.beforeId).sort((a,b)=>b.updated_at.localeCompare(a.updated_at)||b.id.localeCompare(a.id)).slice(0,26)};
}
