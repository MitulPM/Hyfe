/** Relationship flags are presentation hints only, not authorization.
 * Every protected RPC independently verifies the database gate and actor. */
export type RelationshipCapabilities={recruiting:boolean;sponsorship:boolean};
export const closedRelationships:RelationshipCapabilities=Object.freeze({recruiting:false,sponsorship:false});
export function relationshipCapabilities(value:unknown):RelationshipCapabilities{
 if(!value||typeof value!=="object")return closedRelationships;
 const r=value as Record<string,unknown>;
 return {recruiting:r.recruiting_enabled===true,sponsorship:r.sponsorship_enabled===true};
}
