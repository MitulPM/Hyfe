import {redirect,type LoaderFunctionArgs} from "react-router";
import {modeForLocation,modeInfo} from "../domain/workspace-mode";
export function loader({request,params}:LoaderFunctionArgs){const url=new URL(request.url);const path=url.pathname;if(path.startsWith("/app/event/")&&params.eventId&&/^[0-9a-f-]{36}$/i.test(params.eventId))return redirect(`/app/events/${params.eventId}`);if(path==="/jobs")return redirect("/events");if(path==="/app/organize")return redirect("/organize");if(path==="/events/create")return redirect("/organize/events/new");const mode=modeForLocation(path);return redirect(modeInfo[mode].home);}
export function action(){return Response.json({error:"This workflow has been retired. Use the relevant approved workspace."},{status:410});}
