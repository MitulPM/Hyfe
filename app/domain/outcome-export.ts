import {z} from "zod";
import {judgedPublicationSchema} from "../components/judged-results";
export const nonJudgedPublicationSchema=z.object({event_version:z.number().int().positive(),published_at:z.string(),registrations:z.number().int().nonnegative(),teams:z.number().int().nonnegative(),submitted_projects:z.number().int().nonnegative()});
export const outcomeExportFormat=z.enum(["csv","json"]);
type Counts=z.infer<typeof nonJudgedPublicationSchema>;
type Judged=z.infer<typeof judgedPublicationSchema>;
export function outcomeDocument(title:string,publication:Counts|Judged){
 const base={event:title,publication_kind:"payload" in publication?"judged":"unjudged",published_at:publication.published_at,
  disclaimer:"Recorded registrations are not attendance. No hiring, sponsor reach or talent rating is inferred."};
 if("payload" in publication)return {...base,version:publication.publication_version,version_kind:"result_publication",methodology:publication.payload.methodology,
  source_hash:publication.source_hash,correction_reason:publication.correction_reason,registrations:publication.payload.registrations,teams:publication.payload.teams,submitted_projects:publication.payload.submitted_projects,complete_judge_assessments:publication.payload.judge_assessment_count,rubric:publication.rubric_snapshot,placements:publication.payload.placements};
 return {...base,version:publication.event_version,version_kind:"event_version",methodology:"Recorded active registrations, active teams and submitted projects at publication; judging not enabled.",registrations:publication.registrations,teams:publication.teams,submitted_projects:publication.submitted_projects,placements:[]};
}
export type OutcomeDocument=ReturnType<typeof outcomeDocument>;
/** Every string is quoted, with spreadsheet formulas neutralized. Numbers are
 * emitted as numbers. Do not pass arbitrary JSON, identities or raw evidence. */
export function csvCell(value:unknown):string{
 if(typeof value==="number"&&Number.isFinite(value))return String(value);
 const t=String(value??"");const safe=/^[\s\uFEFF]*[=+\-@]/.test(t)||/^[\t\r\n]/.test(t)?"'"+t:t;
 return '"'+safe.replaceAll('"','""')+'"';
}
export function outcomeCSV(doc:OutcomeDocument){
 const lines:unknown[][]=[["Record","Label","Value","Unit","Judges"],["publication","Event",doc.event],["publication","Kind",doc.publication_kind],["publication","Version",doc.version,doc.version_kind],["publication","Published at",doc.published_at],["methodology","Method",doc.methodology],["caveat","Interpretation",doc.disclaimer],
 ["count","Active registrations",doc.registrations],["count","Active teams",doc.teams],["count","Submitted projects",doc.submitted_projects]];
 if("source_hash" in doc){lines.push(["publication","Source fingerprint",doc.source_hash],["publication","Correction reason",doc.correction_reason],["count","Complete judge assessments",doc.complete_judge_assessments]);for(const c of doc.rubric??[])lines.push(["criterion",c.title,c.weight_bps/100,"%"]);for(const p of doc.placements)lines.push(["placement",p.project,p.score,"score/100; rank "+p.rank,p.judge_count]);}
 return lines.map(r=>Array.from({length:5},(_,i)=>csvCell(r[i])).join(",")).join("\r\n")+"\r\n";
}
export function outcomeDownloadHref(slug:string,kind:"judged"|"unjudged",version:number,format:"csv"|"json"="csv",ownerId?:string){
 const base=ownerId?"/organize/events/"+ownerId+"/outcome-download":"/events/"+encodeURIComponent(slug)+"/outcome-download";
 return base+"?"+new URLSearchParams({kind,version:String(version),format});
}
