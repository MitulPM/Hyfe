import { createClient } from "../server/db/supabase/server";
import { scopedId } from "../server/event-scope";
import { Link, useLoaderData } from "react-router";
import { getMyTeamSubmission, listEventAnnouncements,listEventSubmissions } from "../server/queries";
import {parseScopedFilters,type ScopedFilters} from "../domain/event-operations";
import {ScopedListFilters,ScopedListPager} from "../components/scoped-list-controls";
import {EventNavigation} from "../components/event-navigation";
import {Heading,Notice,Row} from "../components/workspace-ui";
import {Code2} from "lucide-react";
import { requireAuth,hasRole } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";
import { StatusBadge } from "../components/shared";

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

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load submissions</h1>
					<p className="text-muted-text text-sm mb-6">{error}</p>
				</div>
			</div>
		);
	}

 if(ownedSubmissions&&ownedEvent)return <section className="dashboard"><EventNavigation eventId={ownedEvent.id} owner judging={ownedEvent.judging_enabled} active="projects"/><Heading title="Event projects" description={ownedEvent.title}/>{filters&&<ScopedListFilters path="/submissions" event={eventId} filters={filters} queryLabel="Find project" statuses={[{value:"all",label:"All projects"},{value:"draft",label:"Draft"},{value:"submitted",label:"Submitted"},{value:"withdrawn",label:"Withdrawn"}]}/>}<div className="overview-list">{ownedSubmissions.length?ownedSubmissions.map(s=><Row key={s.id} title={s.title} detail={(s.teams?.name??"Event team")+" · "+s.status} to={`/submissions/${s.id}?workspace=organizer`} icon={Code2}/>):<Notice title="No project submissions yet" description="Try a different search, or return as teams submit projects."/>}</div>{filters&&<ScopedListPager path="/submissions" event={eventId} filters={filters} hasNext={!!hasNext}/>}</section>;
	return (
		<div className="min-h-screen flex flex-col">

			<div className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8"><EventNavigation eventId={eventId} owner={false} active="projects"/>
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Submission</h1>
					<p className="text-muted-text mt-2">
						Submit your team's project for this event.
					</p>
				</div>

				<Card>
					<CardHeader>
						<CardTitle>Your submission</CardTitle>
						<CardDescription>
												{submission ? `Status: ${submission.status} (v${submission.version})` : "No submission yet. Create one below."}
											</CardDescription>
					</CardHeader>
					<CardContent className="space-y-6">
						{submission ? (
							<div className="space-y-4">
								<div>
									<h3 className="text-sm font-medium text-muted-text">Title</h3>
									<Link to={`/submissions/${submission.id}`} className="text-primary-text">{submission.title} →</Link>
								</div>
								<div>
									<h3 className="text-sm font-medium text-muted-text">Description</h3>
									<p className="text-muted-text">
										{submission.description || "No description provided."}
									</p>
								</div>
								<div>
									<h3 className="text-sm font-medium text-muted-text">Status</h3>
									<StatusBadge status={submission.status} />
								</div>
								{submission.submitted_at && (
									<div>
										<h3 className="text-sm font-medium text-muted-text">Submitted at</h3>
										<p className="text-primary-text">
											{new Date(submission.submitted_at).toLocaleString()}
										</p>
									</div>
								)}
								{submission.repo_url && (
									<div>
										<h3 className="text-sm font-medium text-muted-text">Repo URL</h3>
										<a href={submission.repo_url} className="text-primary-text hover:underline">
											{submission.repo_url}
										</a>
									</div>
								)}
								{submission.demo_url && (
									<div>
										<h3 className="text-sm font-medium text-muted-text">Demo URL</h3>
										<a href={submission.demo_url} className="text-primary-text hover:underline">
											{submission.demo_url}
										</a>
									</div>
								)}
							</div>
						) : (
							<EmptyState
								title="No submission yet"
								description="Create a submission draft for your team."
								action={
									<Link to={`/submissions/create?event=${eventId}`} className="ButtonTrigger">
										Create submission
									</Link>
								}
							/>
						)}
					</CardContent>
				</Card>

				{announcements && announcements.length > 0 && (
					<section className="mt-8">
						<h2 className="text-lg font-semibold text-primary-text mb-4">Announcements</h2>
						<div className="space-y-3">
							{announcements.map((a) => (
								<Card key={a.id} className="p-4">
									<div className="flex items-start justify-between gap-2">
										<div>
											<h3 className="text-sm font-medium text-primary-text">
												{a.title}
											</h3>
											<p className="text-xs text-muted-text">
												By {a.profiles?.display_name || "Organizer"} ·{" "}
												{new Date(a.created_at).toLocaleDateString()}
											</p>
										</div>
									</div>
									<p className="mt-2 text-sm text-primary-text">{a.body}</p>
								</Card>
							))}
						</div>
					</section>
				)}
			</div>
		</div>
	);
}
