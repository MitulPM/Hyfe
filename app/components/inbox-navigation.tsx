import {ContextNav,type ContextNavItem} from "./patterns";
import {modeHref} from "../domain/workspace-mode";
import {useWorkspaceModePresentation} from "./workspace-presentation";
import "../styles-carbon-account.css";
type InboxSurface="messages"|"notifications"|"invitations";
/** Local shortcut only when the desktop Inbox navigation is hidden. The
 * shell account determines permitted destinations for navigation only. The
 * isolated Lab uses the synthetic account from its independent router. */
export function InboxNavigation({active}:{active:InboxSurface}){
 const presentation=useWorkspaceModePresentation();
 if(!presentation?.allowed)return null;
 const {mode}=presentation;
 const items:ContextNavItem[]=[
  {id:"messages",label:"Messages",to:modeHref("/conversations",mode)},
  {id:"notifications",label:"Notifications",to:modeHref("/notifications",mode)},
 ];
 if(mode==="participant")items.push({id:"invitations",label:"Invitations",to:"/invites"});
 if(!items.some(item=>item.id===active))return null;
 return <div className="carbon-inbox-local-nav"><ContextNav label="Inbox sections" active={active} items={items}/></div>;
}
