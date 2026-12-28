import { MessageSquare, CircleAlert } from "lucide-react";
import { Heading, Notice, Row } from "../components/workspace-ui";
import { Link, useLoaderData } from "react-router";
import { listMyConversations } from "../server/queries";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";

export const loader = async ({ request }: { request: Request }) => {
	await requireAuth(request);
	const { conversations, error } = await listMyConversations(request);
	return { conversations, error };
};

export default function Conversations(){
 const {conversations,error}=useLoaderData() as {conversations:Array<{id:string;event_id:string;type:string;created_at:string;events?:{title:string;slug:string}}>;error:string|null};
 return <section className="dashboard inbox-page"><Heading title="Messages" description="Conversations with your event organizers and teammates."/>{error?<Notice title="Messages unavailable" description="Refresh the page to try again." icon={CircleAlert}/>:!(conversations??[]).length?<Notice title="No conversations yet" description="Conversations associated with your events or teams will appear here." href="/app/events" label="My events" icon={MessageSquare}/>:<div className="overview-list">{conversations.map(c=><Row key={c.id} title={c.events?.title??"Conversation"} detail={`${c.type.replaceAll("_"," ")} · ${new Date(c.created_at).toLocaleDateString()}`} to={`/conversations/${c.id}`} icon={MessageSquare}/>)}</div>}</section>
}
