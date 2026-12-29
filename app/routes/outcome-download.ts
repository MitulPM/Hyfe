import {type LoaderFunctionArgs} from "react-router";
import {z} from "zod";
import {requireAuth,hasRole} from "../server/auth";
import {createClient} from "../server/db/supabase/server";
import {judgedPublicationSchema,judgedPublicationFields} from "../components/judged-results";
import {outcomeDocument,outcomeCSV,nonJudgedPublicationSchema,outcomeExportFormat} from "../domain/outcome-export";
export async function loader({request,params}:LoaderFunctionArgs){
 const url=new URL(request.url),kind=z.enum(["judged","unjudged"]).safeParse(url.searchParams.get("kind")),version=z.coerce.number().int().positive().max(2147483647).safeParse(url.searchParams.get("version")),format=outcomeExportFormat.safeParse(url.searchParams.get("format"));
 if(!kind.success||!version.success||!format.success)throw new Response("Report unavailable",{status:404});
 const db=createClient(request),ownerRoute=!!params.eventId;
 let event;
 if(ownerRoute){
  if(!z.string().uuid().safeParse(params.eventId).success)throw new Response("Report unavailable",{status:404});
  const auth=await requireAuth(request);if(!hasRole(auth.profile,"organizer"))throw new Response("Report unavailable",{status:404});
  event=await db.from("events").select("id,title,slug,judging_enabled").eq("id",params.eventId!).eq("owner_id",auth.user!.id).maybeSingle();
 }else{
  event=await db.from("events").select("id,title,slug,judging_enabled").eq("slug",params.slug??"").not("published_at","is",null).is("cancelled_at",null).maybeSingle();
 }
 if(event.error||!event.data||event.data.judging_enabled!==(kind.data==="judged"))throw new Response("Report unavailable",{status:404});
 const p=kind.data==="judged"?await db.from("judged_result_publications").select(judgedPublicationFields).eq("event_id",event.data.id).eq("publication_version",version.data).maybeSingle():
 await db.from("event_outcome_snapshots").select("event_version,published_at,registrations,teams,submitted_projects").eq("event_id",event.data.id).eq("event_version",version.data).maybeSingle();
 const parsed=kind.data==="judged"?judgedPublicationSchema.safeParse(p.data):nonJudgedPublicationSchema.safeParse(p.data);
 if(p.error||!parsed.success)throw new Response("Report unavailable",{status:404});
 const document=outcomeDocument(event.data.title,parsed.data),extension=format.data;
 return new Response(extension==="csv"?outcomeCSV(document):JSON.stringify(document,null,2),{headers:{
  "Content-Type":extension==="csv"?"text/csv; charset=utf-8":"application/json; charset=utf-8",
  "Content-Disposition":`attachment; filename="hyfe-outcomes-${version.data}.${extension}"`,
  "Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"
 }});
}
