import {Form,Link,useLoaderData,type LoaderFunctionArgs} from "react-router";
import {eventTimeLabel} from "../domain/event-time";
import {Heading,Notice,Row} from "../components/workspace-ui";
import {sponsorDb,headers} from "../server/stage-b-sponsor";
import {type Opportunity,afterCursor,uuid} from "../domain/stage-b-sponsor";
export {headers};
export async function loader({request}:LoaderFunctionArgs){
 const db=await sponsorDb(request,"sponsor"),url=new URL(request.url),q=(url.searchParams.get("q")??"").slice(0,100),after=uuid.safeParse(url.searchParams.get("after"));
 const {data,error}=await db.rpc("my_sponsor_opportunities",{p_query:q,p_after:after.success?after.data:null});
 return {items:(data??[]) as Opportunity[],q,unavailable:!!error};
}
export default function SponsorEvents(){const {items,q,unavailable}=useLoaderData<typeof loader>();const next=afterCursor(items);return <section className="dashboard"><Heading title="Sponsorship opportunities" description="Find published hackathons with organizer-defined packages." action={<Link className="workspace-secondary" to="/sponsor/interests">Your interests</Link>}/>{unavailable?<Notice title="Sponsorship is not available" description="New sponsorship opportunities are not currently open."/>:<><Form method="get" className="settings-form"><label htmlFor="sponsor-q">Find an event</label><input id="sponsor-q" name="q" defaultValue={q} placeholder="Event or city" maxLength={100}/><button className="ButtonTrigger">Search</button></Form><section className="overview-section"><header><h2>Matching events</h2></header>{items.length?<div className="overview-list">{items.slice(0,25).map(item=><Row key={item.id} title={item.title} detail={`${item.city??item.mode} · ${eventTimeLabel(item.starts_at,item.timezone,false)??"Date TBA"} · ${item.package_count} available package${item.package_count===1?"":"s"}`} to={`/sponsor/events/${item.id}`}/>)}</div>:<Notice title="No matching opportunities" description="Try another search or check back when packages are published."/>}{next&&<Link className="workspace-secondary" to={`?q=${encodeURIComponent(q)}&after=${next}`}>Next events</Link>}</section></>}</section>}
