import {type LoaderFunctionArgs} from "react-router";
import {createClient,getVerifiedUser} from "../server/db/supabase/server";
export async function loader({request}:LoaderFunctionArgs){
 const db=createClient(request),auth=await getVerifiedUser(request,db),user=auth.data.user;
 if(auth.error||!user)return new Response("Sign in required",{status:401,headers:{"Cache-Control":"private, no-store"}});
 const id=user.id,limit=1000;
 const [profile,privacy,adult,roles,consent]=await Promise.all([
  db.from("profiles").select("display_name,headline,identity_kind,created_at,updated_at").eq("id",id).maybeSingle(),
  db.from("privacy_settings").select("talent_visible,recruiter_contact_consent,updated_at").eq("user_id",id).maybeSingle(),
  db.from("adult_attestations").select("adult_confirmed,policy_version,attested_at").eq("user_id",id).maybeSingle(),
  db.from("role_grants").select("role,approved_at,revoked_at").eq("user_id",id).order("approved_at",{ascending:false}),
  db.from("consent_events").select("purpose,version,granted,granted_at,withdrawn_at").eq("user_id",id).order("granted_at",{ascending:false}).order("id",{ascending:false}).range(0,limit-1)
 ]);
 if(!profile.data||[profile,privacy,adult,roles,consent].some(v=>v.error))return new Response("Account summary unavailable",{status:503,headers:{"Cache-Control":"private, no-store"}});
 const summary={
  format:"hyfe-account-summary-v1",generated_at:new Date().toISOString(),
  scope:"Your profile, current privacy choices, adult confirmation, role receipts and up to 1000 recent consent records. This is not a complete data portability export. Contact support for additional data or deletion requests.",
  account:{email:user.email??null,...profile.data},privacy:privacy.data,adult_confirmation:adult.data,role_receipts:roles.data??[],recent_consent_history:consent.data??[],consent_history_limit:limit
 };
 return new Response(JSON.stringify(summary,null,2),{headers:{"Content-Type":"application/json; charset=utf-8","Content-Disposition":'attachment; filename="hyfe-account-summary.json"',"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
}
