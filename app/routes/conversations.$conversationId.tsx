import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData, Form, useNavigation,
} from "react-router";
import {threadPage,historyHref} from "../domain/conversation";
import {useActiveRefresh} from "../components/use-active-refresh";
import {PageContainer,PageHeader,DateTime} from "../components/patterns";
import {InboxNavigation} from "../components/inbox-navigation";
import {InlineError,EmptyState,Status} from "../components/ui/feedback";
import {Field,FormActions} from "../components/ui/field";
import "../styles-carbon-account.css";
import {ArrowLeft,ArrowUp,Send} from "lucide-react";
import { sendMessage } from "../server/commands";
import { createClient } from "../server/db/supabase/server";
import { requireAuth } from "../server/auth";
import {z} from "zod";
import {modeHref,parseMode,type WorkspaceMode} from "../domain/workspace-mode";
import {useReceiptForm} from "../components/use-receipt-form";

import { Button } from "../components/ui/button";
import {Textarea} from "../components/ui/input";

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

 if(error)return <PageContainer measure="reading"><PageHeader title="Conversation unavailable" context={<Link to={modeHref("/conversations",mode)} className="workspace-back">Messages</Link>}/><InlineError title="Unable to load messages" description="Refresh to retry. No messages have been sent."/></PageContainer>;

	return (
		<PageContainer className="carbon-account conversation-workspace carbon-thread" measure="reading">

			<div className="conversation-content">
				{actionData?.error && (
					<InlineError title="Action not completed" description={actionData.error}/>
				)}

				<div className="mb-6">
					<Link to={modeHref("/conversations",mode)} className="workspace-back"><ArrowLeft size={16}/> Messages</Link><PageHeader title={history?.team_name??"Conversation"} description={history?.event_title??"Your team messages"}/><InboxNavigation active="messages"/>
					{history?.read_only&&<Status kind="neutral" label="Read-only history"/>}
				</div>

				<nav className="thread-history-nav" aria-label="Message history">{history?.older&&<Link className="workspace-secondary" to={modeHref(historyHref(conversationId,history.older),mode)}><ArrowUp size={16}/> Older messages</Link>}{before&&<Link className="workspace-secondary" to={modeHref(historyHref(conversationId,null),mode)}>Latest messages</Link>}</nav>
 <div className="thread-message-list carbon-thread-list" aria-label="Messages">
					{messages && messages.length > 0 ? (
						messages.map((m) => (
							<div key={m.id} className="conversation-message" data-sender={m.sender_id===userId?"self":"other"}><span className="conversation-avatar" aria-hidden="true">{(m.profiles?.display_name||"?").slice(0,1).toUpperCase()}</span>
								<div className="flex-1">
									<p className="text-xs text-muted-text">
										{m.profiles?.display_name || "Unknown"} ·{" "}
										<DateTime value={m.created_at} zone="UTC"/>
									</p>
									<p className="carbon-message-body">{m.body}</p>
 {m.sender_id!==userId&&(<>{blocked.includes(m.sender_id)&&<span className="settings-caption">Blocked · <Link to="/support">Manage blocks</Link></span>}<details className="carbon-account-disclosure carbon-safety"><summary>Safety options</summary><p className="settings-caption">Blocking stops new interactions with this member, including this shared conversation. Existing messages remain.</p>{!blocked.includes(m.sender_id)&&<Form method="post"><input type="hidden" name="target" value={m.sender_id}/><button className="workspace-secondary" name="action" value="block" disabled={pending}>Block {m.profiles?.display_name??"member"}</button></Form>}<Form method="post" className="settings-form"><input type="hidden" name="message_id" value={m.id}/><input type="hidden" name="report_key" value={reportKeys[m.id]}/><Field label="Report this message privately" id={"report-reason-"+m.id} required><Textarea name="reason" maxLength={2000} rows={2} placeholder="Describe what happened"/></Field><button className="workspace-secondary" name="action" value="report" disabled={pending}>Send safety report</button></Form></details></>)}
								</div>
							</div>
						))
					) : (
						<EmptyState kind={before?"exhausted":"new"} title={before?"No earlier messages":"No messages yet"} description="Messages sent in this conversation appear here."/>
					)}
				</div>

				{!before&&messages.length>0&&<Form method="post" className="mt-3"><input type="hidden" name="message_id" value={messages.at(-1)!.id}/><Button type="submit" name="action" value="mark_read" variant="outline" disabled={pending}>Mark read</Button></Form>}
 {!history?.read_only&&!before&&<Form {...composer} method="post" className="thread-composer">
 <input type="hidden" name="request_key" value={requestKey}/>
 <div className="carbon-compose"><Field label="Message" id="compose-message" required><Textarea name="body" placeholder="Type a message…" rows={3}/></Field><FormActions><Button type="submit" disabled={pending}><Send size={16} aria-hidden="true"/>{pending?"Sending…":"Send"}</Button></FormActions></div>
				</Form>}
			</div>
		</PageContainer>
	);
}
