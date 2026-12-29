import {createContext,useContext} from "react";
/** Presentation only. Never use this to authorize a query or action. */
export const WorkspacePresentationContext=createContext(false);
export const useWorkspacePresentation=()=>useContext(WorkspacePresentationContext);
