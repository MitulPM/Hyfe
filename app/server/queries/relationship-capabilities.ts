import {createClient} from "../db/supabase/server";
import {requestRead} from "../db/supabase/cookies";
import {closedRelationships,relationshipCapabilities} from "../../domain/relationship-capabilities";
const key=Symbol("relationship-capabilities");
export function getRelationshipCapabilities(request:Request){return requestRead(request,key,async()=>{
 const result=await createClient(request).from("hyfe_relationship_controls").select("recruiting_enabled,sponsorship_enabled").maybeSingle();
 return result.error?closedRelationships:relationshipCapabilities(result.data);
});}
