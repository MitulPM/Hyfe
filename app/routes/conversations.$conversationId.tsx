import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData, Form, useNavigation,
} from "react-router";
import { getConversationMessages } from "../server/queries";
import { sendMessage } from "../server/commands";
import { createClient } from "../server/db/supabase/server";
import { requireAuth } from "../server/auth";
import {z} from "zod";
import {useReceiptForm} from "../components/use-receipt-form";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";

export const loader = async ({ request, params }: { request: Request; params: Record<string, string> }) => {
	const auth=await requireAuth(request);
	const {data:thread,error:threadError}=await createClient(request).from("conversations").select("id").eq("id",params.conversationId!).maybeSingle();
 if(threadError||!thread)throw new Response("Conversation unavailable",{status:404});
 const { messages, error } = await getConversationMessages(request, params.conversationId!);
	const blocks=await createClient(request).rpc("list_my_blocked_users");
 return { messages, error, reportKeys:Object.fromEntries((messages??[]).map((m:{id:string})=>[m.id,crypto.randomUUID()])), conversationId: params.conversationId,requestKey:crypto.randomUUID(),userId:auth.user!.id,blocked:(blocks.data??[]).map((b:{user_id:string})=>b.user_id) };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
	await requireAuth(request);
 const form=await request.formData();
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
 return redirect(`/conversations/${params.conversationId}`);
 }
 if(form.get("action")==="mark_read"){
 const {error}=await createClient(request).rpc("mark_my_thread_read",{p_thread:params.conversationId!,p_message:String(form.get("message_id")??"")});
 if(error)return Response.json({error:error.message},{status:400});
 return redirect(`/conversations/${params.conversationId}`);
 }
 form.set("conversation_id",params.conversationId!);
 const result = await sendMessage(request, form);
	if (result.error) {
		return Response.json({ error: result.error }, { status: 400 });
	}
	return redirect(`/conversations/${params.conversationId}`);
};

export default function ConversationDetail() {
	const { messages, error, conversationId,requestKey,userId,blocked,reportKeys } = useLoaderData() as {
		messages: Array<{
			id: string;
			body: string;
			created_at: string;
			sender_id: string;
			profiles?: { display_name: string };
		}>;
		error: string | null;
		conversationId: string;requestKey:string;userId:string;blocked:string[];reportKeys:Record<string,string>;
	};
	const pending=useNavigation().state!=="idle";
	const actionData = useActionData() as { error?: string } | undefined;
 const composer=useReceiptForm(requestKey,actionData?.error);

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
		<div className="min-h-screen flex flex-col">

			<div className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				{actionData?.error && (
					<div className="mb-6 p-4 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-sm">
						{actionData.error}
					</div>
				)}

				<div className="mb-6">
					<Link to="/conversations" className="workspace-back">← Messages</Link><h1 className="text-2xl font-bold text-primary-text">Conversation</h1>
					<p className="text-muted-text mt-2">
						Only current members can access this conversation.
					</p>
				</div>

				<div className="bg-raised-surface border border-border rounded-lg p-4 min-h-[300px] max-h-[600px] overflow-y-auto space-y-3">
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

				{messages.length>0&&<Form method="post" className="mt-3"><input type="hidden" name="message_id" value={messages.at(-1)!.id}/><Button type="submit" name="action" value="mark_read" variant="outline" disabled={pending}>Mark read</Button></Form>}
 <Form {...composer} method="post" className="mt-4">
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
				</Form>
			</div>
		</div>
	);
}
