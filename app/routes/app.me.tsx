import {useRelationshipCapabilities} from "../components/relationship-context";
import { useEffect, useState } from "react";
import { Form, Link, useActionData, useLoaderData, useNavigation, useLocation, type ActionFunctionArgs } from "react-router";
import { UserRound, Download, ArrowUpRight } from "lucide-react";
import { requireAuth } from "../server/auth";
import { createClient } from "../server/db/supabase/server";
import { isStudent,mayUseMode,mayRequestMode,workspaceModes,type ModeAccount } from "../domain/workspace-mode";
import {PageContainer,PageHeader,Section} from "../components/patterns";
import {Field,FormActions,FieldGroup} from "../components/ui/field";
import {Input} from "../components/ui/input";
import {Button} from "../components/ui/button";
import {InlineError,Receipt,Status} from "../components/ui/feedback";
import "../styles-carbon-account.css";
export const loader=({request}:{request:Request})=>requireAuth(request);
export async function action({request}:ActionFunctionArgs){
 if(request.headers.get("Origin")!==new URL(request.url).origin)return Response.json({error:"Invalid request origin"},{status:403});
 const auth=await requireAuth(request);const form=await request.formData();const db=createClient(request);
 if(form.get("intent")==="profile"){
  const name=String(form.get("display_name")??"").trim(),headline=String(form.get("headline")??"").trim();if(!name||name.length>120||headline.length>200)return Response.json({error:"Enter a name and a headline of up to 200 characters."},{status:400});
  const {data,error}=await db.from("profiles").update({display_name:name,headline}).eq("id",auth.user!.id).select("id").maybeSingle();if(error||!data)return Response.json({error:"Profile changes could not be confirmed. Try again."},{status:400});
  return Response.json({saved:"profile"});
 }else if(form.get("intent")==="privacy"){
  if(!isStudent(auth.profile?.identity_kind))return Response.json({error:"Student consent settings only."},{status:403});
  const visible=form.get("talent_visible")==="on",contact=visible&&form.get("recruiter_contact_consent")==="on";
  const {error}=await db.rpc("set_my_privacy",{p_visible:visible,p_contact:contact});if(error)return Response.json({error:error.code==="PGRST202"?"Privacy choices could not be saved yet. Please contact support.":error.message},{status:400});
  return Response.json({saved:"privacy"});
 }else return Response.json({error:"Unknown settings action"},{status:400});
}

export default function AccountSettings(){
 const {recruiting}=useRelationshipCapabilities(),{user,profile,error}=useLoaderData<typeof loader>();
 const location=useLocation(),navigation=useNavigation(),pending=navigation.state!=="idle",action=useActionData() as {error?:string;saved?:"profile"|"privacy"}|undefined;
 const settings=profile?.privacy_settings as {talent_visible:boolean;recruiter_contact_consent:boolean}|null|undefined;
 const known=typeof settings?.talent_visible==="boolean"&&typeof settings?.recruiter_contact_consent==="boolean";
 const [visible,setVisible]=useState(!!settings?.talent_visible),[contact,setContact]=useState(!!settings?.recruiter_contact_consent),[profileDirty,setProfileDirty]=useState(false);
 useEffect(()=>{setVisible(!!settings?.talent_visible);setContact(!!settings?.recruiter_contact_consent)},[settings?.talent_visible,settings?.recruiter_contact_consent]);
 useEffect(()=>{if(action?.saved==="profile"&&!pending)setProfileDirty(false)},[action?.saved,pending]);
 if(error||!user||!profile)return <PageContainer measure="form"><PageHeader title="Account settings"/><InlineError title="Profile unavailable" description="Try signing in again." action={<Link className="workspace-secondary" to="/login">Sign in again</Link>}/></PageContainer>;
 const roles=(profile.role_grants??[]) as {role:string;revoked_at:string|null}[],active=roles.filter(r=>r.revoked_at===null).map(r=>r.role);
 const account:ModeAccount={name:profile.display_name,roles:active,identityKind:profile.identity_kind};
 return <PageContainer className="carbon-account" measure="wide">
  <PageHeader title="Account settings" description="Your profile, sharing choices and workspace permissions."/>
  <nav className="carbon-settings-nav" aria-label="Settings sections">{([["profile","Profile"],["privacy","Privacy"],["access","Access"],["data-help","Data & help"]] as const).map(([id,label])=><Link key={id} to={{pathname:location.pathname,search:location.search,hash:"#"+id}} aria-current={location.hash==="#"+id?"location":undefined}>{label}</Link>)}</nav>
  {action?.error&&<InlineError title="Changes not confirmed" description={action.error}/>}
  {action?.saved&&!pending&&<Receipt receipt={{state:"confirmed",result:action.saved==="profile"?"Profile saved":"Privacy choices saved",target:action.saved==="profile"?"Your profile":"Recruiter visibility and contact"}}/>}
  <div className="carbon-account-identity"><span className="carbon-person-avatar"><UserRound size={26} aria-hidden="true"/></span><div><strong>{profile.display_name}</strong><p>{user.email}</p><span>{profile.identity_kind??"Identity not available"}</span></div></div>
  <Section id="profile" title="Profile" description="Help people you work with recognize you.">
   <Form method="post" className="carbon-account-form" onChange={e=>{const data=new FormData(e.currentTarget);setProfileDirty(String(data.get("display_name")??"").trim()!==profile.display_name||String(data.get("headline")??"").trim()!==(profile.headline??""));}}><input type="hidden" name="intent" value="profile"/>
    <Field label="Display name" id="display_name" required><Input name="display_name" defaultValue={profile.display_name} maxLength={120}/></Field>
    <Field label="Headline" id="headline" optional><Input name="headline" defaultValue={profile.headline??""} maxLength={200}/></Field>
    <FormActions><Button type="submit" variant={profileDirty?"default":"outline"} disabled={pending}>Save profile</Button>{profileDirty&&<span role="status" className="settings-caption">Unsaved profile changes</span>}</FormActions>
   </Form>
  </Section>
  <Section id="privacy" title="Privacy & consent" description="Control your eligibility for recruiter discovery and new interview requests.">
   {isStudent(profile.identity_kind)?<Form method="post" className="carbon-account-form"><input type="hidden" name="intent" value="privacy"/>
    {!known&&<InlineError title="Saved choices unavailable" description="These controls show a new choice, not confirmed current preferences. You may explicitly withdraw by saving both unchecked."/>}
    {!recruiting&&<Status kind="neutral" label="Recruiting not available"/>}
    <FieldGroup legend="Recruiter access"><label className="carbon-account-toggle"><span><strong>Visible to recruiters</strong><small>Allows eligible profile and reviewed project evidence to appear to approved recruiters when discovery is available.</small></span><input className="hyfe-switch" type="checkbox" name="talent_visible" checked={visible} onChange={e=>{setVisible(e.target.checked);if(!e.target.checked)setContact(false)}}/></label>
    <label className="carbon-account-toggle"><span><strong>Recruiter contact consent</strong><small>Allows approved recruiters to request interviews while your profile is visible.</small></span><input className="hyfe-switch" type="checkbox" name="recruiter_contact_consent" checked={contact&&visible} disabled={!visible} onChange={e=>setContact(e.target.checked)}/></label></FieldGroup>
    <p className="carbon-account-caption">Withdraw at any time. Existing request history is retained; new discovery and contact stop when permission is withdrawn.</p>
    <FormActions><Button type="submit" variant={!known||visible!==!!settings?.talent_visible||contact!==!!settings?.recruiter_contact_consent?"default":"outline"} disabled={pending}>Save privacy choices</Button>{recruiting&&<Link className="workspace-secondary" to="/app/interviews">Skills and interviews</Link>}</FormActions>
   </Form>:<p className="carbon-account-caption">Participant consent settings are not available for professional accounts.</p>}
  </Section>
  <Section id="access" title="Workspace access" description="Profile edits do not grant permissions. Elevated access requires approval.">
   <dl className="carbon-account-list">{workspaceModes.map(role=><div key={role}><dt className="capitalize">{role}</dt><dd>{mayUseMode(account,role)?<Status kind="success" label="Active"/>:mayRequestMode(account,role)?<Status kind="neutral" label={roles.some(r=>r.role===role&&r.revoked_at!==null)?"Revoked":"Approval required"}/>:<Status kind="neutral" label="Not available to this identity"/>}</dd></div>)}</dl>
   {active.includes("operator")&&<div className="carbon-account-inline"><Status kind="info" label="Operator"/><Link className="workspace-secondary" to="/app/settings/approvals">Review workspace access</Link><Link className="workspace-secondary" to="/app/admin/preview">Admin test workspace</Link></div>}
  </Section>
  <Section id="data-help" title="Your information" description="Download a bounded account summary containing your profile, permissions, recent consent records and recent relationship activity where available.">
   <div className="carbon-account-inline"><a className="workspace-secondary" href="/app/account-summary-download" download><Download size={16}/> Download account summary</a><Link className="workspace-secondary" to="/support?category=privacy">Privacy or deletion request <ArrowUpRight size={14}/></Link></div>
  </Section>
 </PageContainer>
}
