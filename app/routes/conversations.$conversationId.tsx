import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData, Form, useNavigation,
} from "react-router";
import {threadPage,historyHref} from "../domain/conversation";
import {useActiveRefresh} from "../components/use-active-refresh";
import {Heading,Notice} from "../components/workspace-ui";
import {ArrowLeft,MessageSquare,ArrowUp,Send} from "lucide-react";
import { sendMessage } from "../server/commands";
import { createClient } from "../server/db/supabase/server";
import { requireAuth } from "../server/auth";
import {z} from "zod";
import {modeHref,parseMode,type WorkspaceMode} from "../domain/workspace-mode";
import {useReceiptForm} from "../components/use-receipt-form";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";

export const loader = async ({ request, params }: { request: Request; params: Record<string, string> }) => {
	const auth=await requireAuth(request);
	const {data:thread,error:threadError}=await createClient(request).from("conversations").select("id").eq("id",params.conversationId!).maybeSingle();
 if(threadError||!thread)throw new Response("Conversation unavailable",{status:404});
 const search=new URL(request.url).searchParams,before=z.string().uuid().safeParse(search.get("before")),mode=parseMode(search.get("workspace"))??"participant";
 const db=createClient(request),[page,blocks]=await Promise.all([db.rpc("my_thread_message_page",{p_thread:params.conversationId!,p_before:before.success?before.data:null}),db.rpc("list_my_blocked_users")]);
 const parsed=threadPage.safeParse(page.data),data=parsed.success&&!page.error?parsed.data:null;
 const messages=(data?.messages??[]).map(m=>({...m,profiles:{display_name:m.display_name}}));
 return {mode,messages,error:data?null:"Message history could not be loaded.",history:data,before:before.success?before.data:null,reportKeys:Object.fromEntries(messages.map(m=>[m.id,crypto.randomUUID()])), conversationId:params.conversationId,requestKey:crypto.randomUUID(),userId:auth.user!.id,blocked:(blocks.data??[]).map((b:{user_id:string})=>b.user_id) };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
	await requireAuth(request);
 const form=await request.formData(),mode=parseMode(new URL(request.url).searchParams.get("workspace"))??"participant";
 if(form.get("action")==="report"){
 const v=z.object({message_id:z.string().uuid(),report_key:z.string().uuid(),reason:z.string().trim().min(1).max(2000)}).safeParse(Object.fromEntries(form));
 if(!v.success)return Response.json({error:"Describe the safety issue."},{status:400});
 const {error}=await createClient(request).rpc("report_my_thread_message",{p_thread:params.conversationId!,p_message:v.data.message_id,p_key:v.data.report_key,p_reason:v.data.reason});
 if(error)return Response.json({error:error.message},{status:400});
 return redirect("/support");
 }
 if(form.get("action")==="block"){
 const {error}=await createClient(request).rpc("block_my_thread_member",{p_thread:params.conversationId!,p_target:String(form.get("target")??"")});
 if(error)return Response.json({error:error.message},{status:400});
 return redirect(modeHref(`/conversations/${params.conversationId}`,mode));
 }
 if(form.get("action")==="mark_read"){
 const {error}=await createClient(request).rpc("mark_my_thread_read",{p_thread:params.conversationId!,p_message:String(form.get("message_id")??"")});
 if(error)return Response.json({error:error.message},{status:400});
 return redirect(modeHref(`/conversations/${params.conversationId}`,mode));
 }
 form.set("conversation_id",params.conversationId!);
 const result = await sendMessage(request, form);
	if (result.error) {
		return Response.json({ error: result.error }, { status: 400 });
	}
	return redirect(modeHref(`/conversations/${params.conversationId}`,mode));
};

export default function ConversationDetail() {
	const { messages, error, conversationId,requestKey,userId,blocked,reportKeys,history,before,mode } = useLoaderData<typeof loader>() as {
		messages: Array<{
			id: string;
			body: string;
			created_at: string;
			sender_id: string;
			profiles?: { display_name: string };
		}>;
		error: string | null;history:import("zod").infer<typeof threadPage>|null;before:string|null;mode:WorkspaceMode;
		conversationId: string;requestKey:string;userId:string;blocked:string[];reportKeys:Record<string,string>;
	};
	const pending=useNavigation().state!=="idle";
	const actionData = useActionData() as { error?: string } | undefined;
 const composer=useReceiptForm(requestKey,actionData?.error);
 useActiveRefresh(!before&&!history?.read_only);

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load messages</h1>
					<p className="text-muted-text text-sm mb-6">{error}</p>
				</div>
			</div>
		);
	}

	return (
		<section className="dashboard conversation-workspace">

			<div className="conversation-content">
				{actionData?.error && (
					<div className="mb-6 p-4 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-sm">
						{actionData.error}
					</div>
				)}

				<div className="mb-6">
					<Link to={modeHref("/conversations",mode)} className="workspace-back"><ArrowLeft size={16}/> Messages</Link><Heading title={history?.team_name??"Conversation"} description={history?.event_title??"Your team messages"}/>
					{history?.read_only&&<p role="status" className="settings-caption">This conversation is closed. Existing messages remain available.</p>}
				</div>

				<nav className="thread-history-nav" aria-label="Message history">{history?.older&&<Link className="workspace-secondary" to={modeHref(historyHref(conversationId,history.older),mode)}><ArrowUp size={16}/> Older messages</Link>}{before&&<Link className="workspace-secondary" to={modeHref(historyHref(conversationId,null),mode)}>Latest messages</Link>}</nav>
 <div className="thread-message-list" aria-label="Messages">
					{messages && messages.length > 0 ? (
						messages.map((m) => (
							<div key={m.id} className="conversation-message"><span className="conversation-avatar" aria-hidden="true">{(m.profiles?.display_name||"?").slice(0,1).toUpperCase()}</span>
								<div className="flex-1">
									<p className="text-xs text-muted-text">
										{m.profiles?.display_name || "Unknown"} ·{" "}
										{new Date(m.created_at).toLocaleString()}
									</p>
									<p className="text-sm text-primary-text break-words">{m.body}</p>
 {m.sender_id!==userId&&(<>{blocked.includes(m.sender_id)&&<span className="settings-caption">Blocked · <Link to="/support">Manage blocks</Link></span>}<details className="mt-1 text-xs"><summary>Safety options</summary><p className="settings-caption">Blocking stops new interactions with this member, including this shared conversation. Existing messages remain.</p>{!blocked.includes(m.sender_id)&&<Form method="post"><input type="hidden" name="target" value={m.sender_id}/><button className="workspace-secondary" name="action" value="block" disabled={pending}>Block {m.profiles?.display_name??"member"}</button></Form>}<Form method="post" className="settings-form"><input type="hidden" name="message_id" value={m.id}/><input type="hidden" name="report_key" value={reportKeys[m.id]}/><label htmlFor={"report-reason-"+m.id}>Report this message privately</label><textarea id={"report-reason-"+m.id} name="reason" required maxLength={2000} rows={2} placeholder="Describe what happened"/><button className="workspace-secondary" name="action" value="report" disabled={pending}>Send safety report</button></Form></details></>)}
								</div>
							</div>
						))
					) : (
						<p className="text-sm text-muted-text italic text-center py-4">No messages yet.</p>
					)}
				</div>

				{!before&&messages.length>0&&<Form method="post" className="mt-3"><input type="hidden" name="message_id" value={messages.at(-1)!.id}/><Button type="submit" name="action" value="mark_read" variant="outline" disabled={pending}>Mark read</Button></Form>}
 {!history?.read_only&&!before&&<Form {...composer} method="post" className="thread-composer">
 <input type="hidden" name="request_key" value={requestKey}/>
					<Card className="p-0 border-0 shadow-none">
						<CardContent className="p-3">
							<div className="flex gap-2">
								<Input
									name="body" aria-label="Message"
									placeholder="Type a message…"
									required
									className="flex-1"
								/>
								<Button type="submit" disabled={pending}>{pending?"Sending…":"Send"}</Button>
							</div>
						</CardContent>
					</Card>
				</Form>}
			</div>
		</section>
	);
}
