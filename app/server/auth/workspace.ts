import {redirect} from "react-router";
import {getCurrentUser} from "./index";
import {modeForLocation,modeInfo,mayUseMode,type ModeAccount,type IdentityKind,type WorkspaceMode} from "../../domain/workspace-mode";
/** Only the actual server-read profile/grants are projected into the shell. */
export function accountFromProfile(profile:any):ModeAccount {
 const roles=((profile?.role_grants??[]) as {role:string;revoked_at:string|null}[]).filter(g=>g.revoked_at===null).map(g=>g.role);
 const kind=profile?.identity_kind;const identityKind:IdentityKind|null=["student","organizer","recruiter","sponsor"].includes(kind)?kind:null;
 const raw=profile?.adult_attestations;const attestation=Array.isArray(raw)?raw[0]:raw;
 return {name:String(profile?.display_name??"Hyfe member"),roles,identityKind,adultAttested:!!attestation?.adult_confirmed&&attestation.policy_version==="adult-18-v1",restricted:(Array.isArray(profile?.account_suspensions)?profile.account_suspensions[0]:profile?.account_suspensions)?.suspended===true};
}
export async function requireAccount(request:Request,mode?:WorkspaceMode){
 const url=new URL(request.url);const requested=mode??modeForLocation(url.pathname.replace(/\.data$/,""),url.search);
 const auth=await getCurrentUser(request);if(!auth.user)throw redirect(`/login/${requested}`);
 if(!auth.profile)throw new Response("Account details are temporarily unavailable",{status:503});
 const account=accountFromProfile(auth.profile);if(!account.adultAttested)throw redirect(`/onboarding?mode=${requested}`);
 return {...auth,account};
}
export async function requireWorkspaceMode(request:Request,mode:WorkspaceMode){const auth=await requireAccount(request,mode);if(!mayUseMode(auth.account,mode))throw redirect(modeInfo[mode].home);return auth;}
