import {Link,useLoaderData,type LoaderFunctionArgs} from "react-router";
import {PageContainer,PageHeader,Section} from "../components/patterns";
import {useRelationshipAvailability} from "../components/relationship-context";
import {SponsorQueue} from "../components/stage-b-sponsor-queue";
import {sponsorDb,headers,unavailable} from "../server/stage-b-sponsor";
import {queueView,pageCursor,cursorQuery,type Queue} from "../domain/stage-b-sponsor";
import "../styles-carbon-sponsorship.css";
export {headers};
export async function loader({request}:LoaderFunctionArgs){const db=await sponsorDb(request,"sponsor"),search=new URL(request.url).searchParams;const {data,error}=await db.rpc("my_sponsorship_interest_queue",{p_view:queueView(search),...cursorQuery(pageCursor(search,"interest"))});if(error||!data)throw unavailable();return {queue:data as Queue};}
export default function Interests(){const {queue}=useLoaderData<typeof loader>(),availability=useRelationshipAvailability().sponsorship;return <PageContainer className="sponsor-workbench"><PageHeader title="Sponsorship interests" description="Track responses and continue your existing relationships." actions={availability==="open"?<Link className="ButtonTrigger" to="/sponsor/events">Explore events</Link>:undefined}/><Section title="Your relationships"><SponsorQueue queue={queue}/></Section></PageContainer>}
