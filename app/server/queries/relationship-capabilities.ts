import {createClient} from "../db/supabase/server";
import {requestRead} from "../db/supabase/cookies";
import {relationshipAvailability,type RelationshipCapabilities} from "../../domain/relationship-capabilities";
const key=Symbol("relationship-capabilities");
export function getRelationshipSnapshot(request:Request){return requestRead(request,key,async()=>{
 const {data,error}=await createClient(request).from("hyfe_relationship_controls").select("recruiting_enabled,sponsorship_enabled").maybeSingle();
 const availability=relationshipAvailability(data,error);
 const capabilities:RelationshipCapabilities={recruiting:availability.recruiting==="open",sponsorship:availability.sponsorship==="open"};
 return {capabilities,availability};
});}
export async function getRelationshipCapabilities(request:Request){return (await getRelationshipSnapshot(request)).capabilities;}
