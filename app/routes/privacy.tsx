import {Link} from "react-router";
import {BetaInformation} from "../components/beta-information";
export const meta=()=>[{title:"Beta privacy information | Hyfe"},{name:"description",content:"Understand account information, profile permissions and privacy requests in the restricted Hyfe beta."}];
export default function Privacy(){
 return <BetaInformation title="Your information in Hyfe.">
  <p>This is a factual description of the restricted beta, not a final production privacy policy. Full policy and retention details require review before a broader pilot.</p>
  <h2>Information this beta uses</h2>
  <ul><li>Google sign-in supplies your account name and email.</li><li>Hyfe stores your profile, age self-confirmation, role and consent choices.</li><li>When you participate, it records event registrations, team activity, project submissions and your scoped communications.</li></ul>
  <p>Hyfe asks for adult self-confirmation rather than your date of birth or government identification.</p>
  <h2>What other people can see</h2>
  <p>Published event information is public. Private team messages and submissions have membership and role restrictions. Recruiter discovery and sponsorship relationships are not active in the restricted beta. Changing consent settings does not itself grant another account access.</p>
  <h2>Review or request your information</h2>
  <p>Account settings let you review privacy choices and download a bounded account summary. Use private support for other data requests, including a request to delete your account. A request does not guarantee an immediate deletion.</p>
  <Link className="workspace-secondary" to="/support?category=privacy">Privacy request</Link>
 </BetaInformation>
}
