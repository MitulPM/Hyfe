import {Link,useLoaderData,type LoaderFunctionArgs} from "react-router";
import {Heading} from "../components/workspace-ui";
import {SponsorQueue} from "../components/stage-b-sponsor-queue";
import {sponsorDb,headers,unavailable} from "../server/stage-b-sponsor";
import {queueView,pageCursor,cursorQuery,type Queue} from "../domain/stage-b-sponsor";
export {headers};
export async function loader({request}:LoaderFunctionArgs){const db=await sponsorDb(request,"sponsor"),search=new URL(request.url).searchParams;const {data,error}=await db.rpc("my_sponsorship_interest_queue",{p_view:queueView(search),...cursorQuery(pageCursor(search,"interest"))});if(error||!data)throw unavailable();return {queue:data as Queue};}
export default function Interests(){const {queue}=useLoaderData<typeof loader>();return <section className="dashboard"><Heading title="Your sponsorship interests" description="Review the organizer's response and continue accepted relationships." action={<Link className="ButtonTrigger" to="/sponsor/events">Explore events</Link>}/><section className="overview-section"><SponsorQueue queue={queue}/></section></section>}
