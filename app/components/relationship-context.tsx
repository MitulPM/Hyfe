import {createContext,useContext} from "react";
import {closedRelationships,unavailableRelationships,type RelationshipAvailability,type RelationshipCapabilities} from "../domain/relationship-capabilities";
export const RelationshipContext=createContext<RelationshipCapabilities>(closedRelationships);
export const useRelationshipCapabilities=()=>useContext(RelationshipContext);

export const RelationshipAvailabilityContext=createContext<RelationshipAvailability>(unavailableRelationships);
export const useRelationshipAvailability=()=>useContext(RelationshipAvailabilityContext);
