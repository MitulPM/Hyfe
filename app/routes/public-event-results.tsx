import {Link,useLoaderData,type LoaderFunctionArgs} from "react-router";
import {createClient} from "../server/db/supabase/server";
import {Heading,Notice} from "../components/workspace-ui";
import {JudgedPublicationHistory,judgedPublicationFields,judgedPublicationSchema} from "../components/judged-results";
import {z} from "zod";
import {outcomeDownloadHref} from "../domain/outcome-export";
export async function loader({request,params}:LoaderFunctionArgs){
 const db=createClient(request),event=await db.from("events").select("id,title,slug,judging_enabled").eq("slug",params.slug!).not("published_at","is",null).is("cancelled_at",null).maybeSingle();
 if(event.error||!event.data)throw new Response("Event unavailable",{status:404});
 const [j,n]=await Promise.all([db.from("judged_result_publications").select(judgedPublicationFields).eq("event_id",event.data.id).order("publication_version",{ascending:false}).limit(50),db.from("event_outcome_snapshots").select("event_version,published_at,registrations,teams,submitted_projects").eq("event_id",event.data.id).order("published_at",{ascending:false}).limit(10)]);
 const parsed=z.array(judgedPublicationSchema).safeParse(j.data??[]);
 return {event:event.data,judged:parsed.success?parsed.data:[],counts:n.data??[],error:!!(j.error||n.error||!parsed.success)};
}
export default function PublicEventResults(){const d=useLoaderData<typeof loader>();return <section className="dashboard" style={{paddingInline:16,paddingBottom:36}}><Link to={"/events/"+d.event.slug} className="workspace-back">← Event</Link><Heading title="Event outcomes" description={d.event.title}/>{d.error?<Notice title="Outcomes unavailable" description="Refresh to try again."/>:d.judged.length?<JudgedPublicationHistory publications={d.judged} download={p=>outcomeDownloadHref(d.event.slug,"judged",p.publication_version)}/>:d.counts.length?d.counts.map(p=><section className="dash-panel" key={p.event_version}><p className="feature-caption">Published event version {p.event_version}</p><div className="event-outcome-metrics"><div><b>{p.registrations}</b> Active registrations</div><div><b>{p.teams}</b> Active teams</div><div><b>{p.submitted_projects}</b> Submitted projects</div></div><p className="settings-caption">Recorded registrations are not attendance. No ranking is inferred.</p><a className="workspace-secondary mt-3" download href={outcomeDownloadHref(d.event.slug,"unjudged",p.event_version)}>Download report (CSV)</a></section>):<Notice title="No published outcomes yet" description="Check back after the organizer publishes the report."/>}</section>}
