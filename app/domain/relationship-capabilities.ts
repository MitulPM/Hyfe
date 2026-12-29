/** Relationship flags are presentation hints only, not authorization.
 * Every protected RPC independently verifies the database gate and actor. */
export type RelationshipCapabilities={recruiting:boolean;sponsorship:boolean};
export const closedRelationships:RelationshipCapabilities=Object.freeze({recruiting:false,sponsorship:false});
export function relationshipCapabilities(value:unknown):RelationshipCapabilities{
 if(!value||typeof value!=="object")return closedRelationships;
 const r=value as Record<string,unknown>;
 return {recruiting:r.recruiting_enabled===true,sponsorship:r.sponsorship_enabled===true};
}

/** Presentation of the relationship release-control read, not feature authorization. */
export type RelationshipAvailabilityStatus="open"|"closed"|"schema-missing"|"unavailable";
export type RelationshipAvailability={recruiting:RelationshipAvailabilityStatus;sponsorship:RelationshipAvailabilityStatus};
export const unavailableRelationships:RelationshipAvailability=Object.freeze({recruiting:"unavailable",sponsorship:"unavailable"});
export function availabilityFromCapabilities(c:RelationshipCapabilities):RelationshipAvailability{return {recruiting:c.recruiting?"open":"closed",sponsorship:c.sponsorship?"open":"closed"};}
export function relationshipAvailability(data:unknown,error:{code?:string}|null):RelationshipAvailability{
 if(error){const state=error.code==="PGRST205"||error.code==="42P01"?"schema-missing":"unavailable";return {recruiting:state,sponsorship:state};}
 if(!data||typeof data!=="object")return unavailableRelationships;
 const value=data as Record<string,unknown>;
 if(typeof value.recruiting_enabled!=="boolean"||typeof value.sponsorship_enabled!=="boolean")return unavailableRelationships;
 return availabilityFromCapabilities(relationshipCapabilities(value));
}
