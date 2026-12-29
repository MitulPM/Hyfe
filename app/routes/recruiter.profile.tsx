import {Form,Link,redirect,useActionData,useLoaderData,useNavigation} from "react-router";
import {getMyRecruiterProfile} from "../server/queries";
import {createRecruiterProfile,updateRecruiterProfile} from "../server/commands";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {PageContainer,PageHeader,Stack} from "../components/patterns";
import {Field,FormSection,FormActions} from "../components/ui/field";
import {Input,Textarea} from "../components/ui/input";
import {Button} from "../components/ui/button";
import {InlineError} from "../components/ui/feedback";
import "../styles-carbon-recruitment.css";
export async function loader({request}:{request:Request}){await requireWorkspaceMode(request,"recruiter");return getMyRecruiterProfile(request);}
export async function action({request}:{request:Request}){await requireWorkspaceMode(request,"recruiter");const current=await getMyRecruiterProfile(request);if(current.error)return Response.json({error:"Profile unavailable. Try again."},{status:503});const data=await request.formData();const result=current.profile?await updateRecruiterProfile(request,data):await createRecruiterProfile(request,data);if(result.error)return Response.json({error:result.error,issues:result.issues},{status:400});return redirect("/recruiter/profile");}
export default function ProfessionalProfile(){
 const {profile,error}=useLoaderData<typeof loader>();const action=useActionData() as {error?:string}|undefined;const pending=useNavigation().state!=="idle";
 return <PageContainer measure="form" className="career-page"><PageHeader title="Recruiter profile" description="Organization details you provide. Workspace access is approved separately." actions={<Link className="workspace-secondary" to="/recruit">Back to workspace</Link>}/>
 {error?<InlineError title="Profile unavailable" description={error}/>:<Form method="post" className="career-form"><Stack gap="lg">{action?.error&&<InlineError title="Couldn’t save profile" description={action.error}/>}<FormSection title={profile?"Organization details":"Set up your profile"}><Field label="Company name" id="company_name" required><Input name="company_name" defaultValue={profile?.company_name??""} maxLength={120}/></Field><Field label="Website" id="company_website" optional><Input name="company_website" type="url" defaultValue={profile?.company_website??""}/></Field><Field label="Company size" id="company_size" optional><Input name="company_size" defaultValue={profile?.company_size??""}/></Field><Field label="Industry" id="industry" optional><Input name="industry" defaultValue={profile?.industry??""}/></Field></FormSection><FormSection title="Recruiting context" description="Describe your organization and what you are looking for. These details are self-reported."><Field label="About your organization" id="bio" optional><Textarea name="bio" rows={4} defaultValue={profile?.bio??""}/></Field><Field label="Hiring intent" id="hiring_intent" optional><Textarea name="hiring_intent" rows={3} defaultValue={profile?.hiring_intent??""}/></Field></FormSection><FormActions><Button disabled={pending} type="submit">{pending?"Saving…":profile?"Save changes":"Create profile"}</Button><Link to="/recruit" className="workspace-secondary">Cancel</Link></FormActions></Stack></Form>}</PageContainer>;
}
