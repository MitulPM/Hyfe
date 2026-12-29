import {Link} from "react-router";
import {Brand} from "./brand";
import type {ReactNode} from "react";
import "../styles-workspace-base.css";
import "../styles-workspace.css";
export function BetaInformation({title,children}:{title:string;children:ReactNode}){
 return <div className="hyfe-product-theme hyfe-info-page"><header className="hyfe-info-nav"><Brand/><Link className="workspace-secondary" to="/support">Support</Link></header><article className="hyfe-info-content"><p className="feature-caption">Restricted beta · information notice</p><h1>{title}</h1>{children}<p className="mt-8"><Link className="workspace-secondary" to="/login">Back to sign in</Link></p></article></div>
}
