import {expect,type Page} from "@playwright/test";
/** The ordinary authenticated account download, after real relationship flows
 * and gate closure; no direct service-role read can substitute for this check. */
export async function qualifyRelationshipSummaryUI({origin,participant,recruiter,sponsor,owner}:{origin:string;participant:{page:Page;name:string;email:string;id:string};recruiter:{page:Page;name:string;email:string;id:string};sponsor:{page:Page;name:string;email:string;id:string};owner:{page:Page;name:string;email:string;id:string}}){
 if(origin!=="http://127.0.0.1:5173"||process.env.VITE_SUPABASE_URL!=="http://127.0.0.1:54321")throw Error("Refusing nonlocal download qualification");
 const get=async actor=>{const response=await actor.page.request.get(origin+"/app/account-summary-download");expect(response.status()).toBe(200);expect(response.headers()["cache-control"]).toContain("no-store");expect(response.headers()["content-disposition"]).toContain("attachment");const data=await response.json();expect(data.account.email).toBe(actor.email);expect(data.relationship_activity_status).toBe("available");return data.relationship_activity;};
 const a=await get(participant),r=await get(recruiter),s=await get(sponsor),o=await get(owner);
 expect(a.reviewed_evidence.some(x=>x.state==="withdrawn")).toBeTruthy();expect(a.interview_receipts.some(x=>x.status==="cancelled")).toBeTruthy();expect(a.my_interview_outcomes).toEqual([]);expect(JSON.stringify(a)).not.toContain(recruiter.id);
 expect(r.interview_receipts.length).toBeGreaterThan(0);expect(JSON.stringify(r)).not.toContain(participant.id);
 expect(s.sponsorship_receipts.some(x=>x.status==="accepted")).toBeTruthy();expect(s.my_reported_spend).toEqual([]);expect(s.my_reported_deliverables).toEqual([]);expect(JSON.stringify(s)).not.toContain(owner.id);
 expect(o.my_reported_spend.length).toBeGreaterThan(0);expect(o.my_reported_deliverables.some(x=>x.status==="reported_delivered")).toBeTruthy();expect(JSON.stringify(o)).not.toContain(sponsor.id);
 console.log("RELATIONSHIP_SUMMARY_UI: ordinary authenticated own-account downloads, bounded own-authored records, gate closed, no cross-account private records or IDs.");
}
