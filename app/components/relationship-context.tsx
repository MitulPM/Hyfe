import {createContext,useContext} from "react";
import {closedRelationships,type RelationshipCapabilities} from "../domain/relationship-capabilities";
export const RelationshipContext=createContext<RelationshipCapabilities>(closedRelationships);
export const useRelationshipCapabilities=()=>useContext(RelationshipContext);
