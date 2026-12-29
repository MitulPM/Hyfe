import {Link} from "react-router";
import {BetaInformation} from "../components/beta-information";
export const meta=()=>[{title:"Beta use information | Hyfe"},{name:"description",content:"Learn what the restricted Hyfe beta supports and which workflows are not yet available."}];
export default function Terms(){
 return <BetaInformation title="Using the restricted beta.">
  <p>The following explains current beta functionality; final production terms remain subject to owner review.</p>
  <h2>Account and event access</h2>
  <p>The initial beta requires adult self-confirmation. Organizer, recruiter and sponsor capabilities require independently approved access. Hyfe does not independently verify organizer legitimacy or attendance.</p>
  <h2>Participation and results</h2>
  <p>Event organizers publish event details, coordinate participation and review recorded outcomes. Registrations are not attendance; scores use the event's reviewed judging rubric where judging is enabled.</p>
  <h2>Available capabilities</h2>
  <p>Recruiter and sponsorship relationship workflows are held until the initial event pilot is qualified. Hyfe does not currently process payments or move sponsorship funds.</p>
  <h2>Questions or concerns</h2>
  <p>Use private support to report problems, ask about access or raise a safety concern. This restricted beta is not a staffed emergency service.</p>
  <Link className="workspace-secondary" to="/support">Contact support</Link>
 </BetaInformation>
}
