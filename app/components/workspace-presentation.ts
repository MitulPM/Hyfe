import {createContext,useContext} from "react";
/** Presentation only. Never use this to authorize a query or action. */
export const WorkspacePresentationContext=createContext(false);
export const useWorkspacePresentation=()=>useContext(WorkspacePresentationContext);

import type {WorkspaceMode} from "../domain/workspace-mode";
/** Shell-derived display context. In Lab the account is synthetic; this
 * context never conveys server authority or establishes an authenticated actor. */
export const WorkspaceModePresentationContext=createContext<{mode:WorkspaceMode;allowed:boolean}|null>(null);
export const useWorkspaceModePresentation=()=>useContext(WorkspaceModePresentationContext);
