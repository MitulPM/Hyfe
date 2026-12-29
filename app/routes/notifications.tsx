import { useState } from "react";
import { Bell, CircleAlert } from "lucide-react";
import { Heading, Notice } from "../components/workspace-ui";
import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData, Form, useNavigation,
} from "react-router";
import { listMyNotifications } from "../server/queries";
import { markNotificationRead as markReadCommand } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";
import { StatusBadge } from "../components/shared";

export const loader = async ({ request }: { request: Request }) => {
	await requireAuth(request);
	const { notifications, error } = await listMyNotifications(request);
	return { notifications, error };
};

export const action = async ({ request }: ActionFunctionArgs) => {
	const formData = await request.formData();
	const actionType = formData.get("action");

	if (actionType === "mark_read") {
		const result = await markReadCommand(request, formData);
		if (result.error) {
			return Response.json({ error: result.error }, { status: 400 });
		}
		return redirect("/notifications");
	}

	return Response.json({ error: "unknown_action" }, { status: 400 });
};

export default function Notifications() {
 const {notifications,error}=useLoaderData() as {notifications:Array<{id:string;type:string;resource_type:string;resource_id:string;created_at:string;read_at:string|null;update?:{id:string;event_id:string;title:string}|null}>;error:string|null};
 const actionData=useActionData() as {error?:string}|undefined;const pending=useNavigation().state!=="idle";const [filter,setFilter]=useState<"all"|"unread">("all");const list=notifications??[];const unseen=list.filter(n=>!n.read_at);const visible=filter==="unread"?unseen:list;
 return <section className="dashboard inbox-page"><Heading title="Notifications" description="Updates from your events and teams."/>{actionData?.error&&<p role="alert" className="settings-error">{actionData.error}</p>}<div className="inbox-tabs" aria-label="Filter notifications"><button type="button" aria-pressed={filter==="all"} onClick={()=>setFilter("all")}>All <span>{list.length}</span></button><button type="button" aria-pressed={filter==="unread"} onClick={()=>setFilter("unread")}>Unread <span>{unseen.length}</span></button></div>{error?<Notice title="Notifications unavailable" description="Refresh the page to try again." icon={CircleAlert}/>:!visible.length?<Notice title={filter==="unread"?"You’re all caught up":"No notifications yet"} description={filter==="unread"?"There are no unread updates in this list.":"New updates will appear here."} icon={Bell}/>:<ul className="inbox-list">{visible.map(n=><li key={n.id} className={n.read_at?"":"is-unread"}><span className="inbox-icon"><Bell size={20}/></span><div><strong>{n.update?<Link to={`/app/events/${n.update.event_id}/updates`}>{n.update.title}</Link>:n.resource_type==="judge_assignment"?<Link to={`/app/events/${n.resource_id}/judging`}>Judging invitation</Link>:n.type.replaceAll("_"," ")}</strong><p>{n.resource_type.replaceAll("_"," ")} · {new Date(n.created_at).toLocaleString()}</p><span className="inbox-state">{n.read_at?"Read":"Unread"}</span></div>{!n.read_at&&<Form method="post"><input type="hidden" name="notification_id" value={n.id}/><button className="workspace-secondary" name="action" value="mark_read" disabled={pending}>Mark as read</button></Form>}</li>)}</ul>}</section>
}
