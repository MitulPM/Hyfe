import {Form,Link,useNavigation} from "react-router";
import {ShieldCheck,ArrowRight,Clock3,AlertCircle} from "lucide-react";
import {type WorkspaceMode,type ModeAccount,modeInfo,mayRequestMode,mayUseMode} from "../domain/workspace-mode";

/** Present the actual independent access decision, never infer approval from a mode or profile. */
export function WorkspaceAccess({account,mode,requested,state,error}:{account:ModeAccount;mode:WorkspaceMode;requested:boolean;state?:string|null;error?:string}){
 const nav=useNavigation();const pending=nav.state!=="idle"&&nav.formMethod?.toUpperCase()==="POST";const allowed=mayUseMode(account,mode);const canRequest=mayRequestMode(account,mode);
 if(allowed)return null;
 const blocked=requested&&(state==="denied"||state==="revoked"),waiting=requested&&!blocked;
 const role=modeInfo[mode].label.toLowerCase();const title=blocked?`Your ${role} access is ${state}.`:waiting?`Your ${role} request is pending.`:canRequest?`Request ${role} access.`:`This account cannot use the ${role} workspace.`;
 const description=blocked?"Your existing account remains intact. Contact support if your circumstances have changed.":waiting?"An operator must independently review your request. Signing in or editing your profile does not approve access.":canRequest?"This role requires operator approval. You can request access without changing your existing permissions.":"Your current account type is not eligible for this workspace. Contact support to correct your account type.";
 const Icon=waiting?Clock3:blocked||!canRequest?AlertCircle:ShieldCheck;
 return <section className="carbon-access-panel" aria-labelledby="workspace-access-title"><div className="carbon-access-icon"><Icon size={24} aria-hidden="true"/></div><div><h2 id="workspace-access-title">{title}</h2><p>{description}</p>{error&&<p className="settings-error" role="alert">{error}</p>}{!requested&&canRequest?<Form method="post"><button type="submit" disabled={pending} className="ButtonTrigger" name="intent" value="request">{pending?"Requesting…":"Request access"}<ArrowRight size={16} aria-hidden="true"/></button></Form>:<Link to="/support" className="workspace-secondary">Contact support <ArrowRight size={16} aria-hidden="true"/></Link>}</div></section>;
}
