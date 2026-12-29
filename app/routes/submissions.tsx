import "../styles-carbon-execution.css";
import {PageHeader, RecordList, RecordLink, Section, DateTime} from "../components/patterns";
import {InlineError, Status} from "../components/ui/feedback";
import {safeProjectLink} from "../domain/submission-history";
import {createClient} from "../server/db/supabase/server";
import {scopedId} from "../server/event-scope";
import {Link, useLoaderData} from "react-router";
import {getMyTeamSubmission, listEventAnnouncements, listEventSubmissions} from "../server/queries";
import {parseScopedFilters, type ScopedFilters} from "../domain/event-operations";
import {ScopedListFilters, ScopedListPager} from "../components/scoped-list-controls";
import {EventNavigation} from "../components/event-navigation";
import {Notice} from "../components/workspace-ui";
import {Code2} from "lucide-react";
import {requireAuth, hasRole} from "../server/auth";






export const loader = async ({ request, params }: { request: Request; params: Record<string, string> }) => {
	const auth=await requireAuth(request);
 const eventId=scopedId(request);const db=createClient(request);const own=await db.from("events").select("id,title,judging_enabled").eq("id",eventId).eq("owner_id",auth.user!.id).maybeSingle();
 if(own.data&&hasRole(auth.profile,"organizer")){const filters=parseScopedFilters(new URL(request.url).searchParams,["draft","submitted","withdrawn"]);const rows=await listEventSubmissions(request,eventId,filters);return {submission:null,announcements:[],error:rows.error,eventId,ownedSubmissions:rows.submissions,ownedEvent:own.data,filters,hasNext:rows.hasNext};}
 if(new URL(request.url).searchParams.get("workspace")==="organizer")throw new Response("Event unavailable",{status:404});
 const { submission, error: subError } = await getMyTeamSubmission(request, scopedId(request));
	const { announcements, error: annError } = await listEventAnnouncements(request, scopedId(request));
	return { submission, announcements, error: subError || annError, eventId: scopedId(request) };
};

export default function Submissions() {
	const { submission, announcements, error, eventId, ownedSubmissions,ownedEvent,filters,hasNext } = useLoaderData() as {
		submission: {
			id: string;
			event_id: string;
			team_id: string;
			title: string;
			description: string;
			repo_url: string;
			demo_url: string;
			status: "draft" | "submitted" | "withdrawn";
			submitted_at: string | null;
			version: number;
			created_at: string;
			updated_at: string;
		} | null;
		announcements: Array<{
			id: string;
			title: string;
			body: string;
			created_at: string;
			profiles?: { display_name: string };
		}>;
		error: string | null; eventId: string;ownedSubmissions?:{id:string;title:string;status:string;teams?:{name:string}|null}[];ownedEvent?:{id:string;title:string;judging_enabled:boolean};filters?:ScopedFilters;hasNext?:boolean;
	};

 if(error)return <section className="dashboard carbon-execution"><EventNavigation eventId={eventId} owner={!!ownedEvent} judging={ownedEvent?.judging_enabled} active="projects"/><PageHeader title="Projects"/><InlineError title="Unable to load submissions" description={error}/></section>;
 if(ownedSubmissions&&ownedEvent)return <section className="dashboard carbon-execution"><EventNavigation eventId={ownedEvent.id} owner judging={ownedEvent.judging_enabled} active="projects"/><PageHeader title="Event projects" context={ownedEvent.title}/>{filters&&<ScopedListFilters path="/submissions" event={eventId} filters={filters} queryLabel="Find project" statuses={[{value:"all",label:"All projects"},{value:"draft",label:"Draft"},{value:"submitted",label:"Submitted"},{value:"withdrawn",label:"Withdrawn"}]}/>}<RecordList items={ownedSubmissions} getKey={s=>s.id} label="Event projects" density="compact" empty={<Notice title={filters?.q||filters?.status!=="all"?"No matching projects":"No project submissions yet"} description="Change filters or return as teams submit projects."/>} renderItem={s=><RecordLink to={`/submissions/${s.id}?workspace=organizer`}><span><strong>{s.title}</strong><small>{s.teams?.name??"Team name unavailable"}</small></span><Status label={s.status} kind={s.status==="submitted"?"success":"neutral"}/></RecordLink>}/>{filters&&<ScopedListPager path="/submissions" event={eventId} filters={filters} hasNext={!!hasNext}/>}</section>;
 return <section className="dashboard carbon-execution"><EventNavigation eventId={eventId} owner={false} active="projects"/><PageHeader title="Your submission" actions={submission?<Link className="ButtonTrigger" to={`/submissions/${submission.id}`}>{submission.status==="draft"?"Open draft":"View project"}</Link>:undefined}/>
 {submission?<section className="carbon-execution-sheet"><div className="carbon-execution-meta"><Status label={submission.status} kind={submission.status==="submitted"?"success":"neutral"}/><span>Version {submission.version}</span></div><h2>{submission.title}</h2><p className="carbon-execution-long">{submission.description||"No description provided."}</p>{submission.submitted_at&&<p className="settings-caption">Submitted <DateTime value={submission.submitted_at}/></p>}<div className="carbon-execution-meta">{[["Repository",safeProjectLink(submission.repo_url)],["Demo",safeProjectLink(submission.demo_url)]].map(([label,url])=>url?<a key={label} href={url} target="_blank" rel="noreferrer">{label} ↗</a>:null)}</div></section>:<Notice title="No submission yet" description="Create a draft for your eligible team." href={`/submissions/create?event=${eventId}`} label="Create submission" icon={Code2}/>}
 {announcements?.length>0&&<Section title="Event updates" actions={<Link className="workspace-secondary" to={`/app/events/${eventId}/updates`}>All updates</Link>}>{announcements.map(a=><article className="carbon-execution-article" key={a.id}><h3>{a.title}</h3><p className="settings-caption">{a.profiles?.display_name||"Organizer"} · <DateTime value={a.created_at}/></p><p className="carbon-execution-long">{a.body}</p></article>)}</Section>}</section>;
}
