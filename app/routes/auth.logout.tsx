import { redirect, type ActionFunctionArgs } from "react-router";
import {intentCookie} from "../server/auth/mode-intent";
import { createClient } from "../server/db/supabase/server";
export async function action({request}:ActionFunctionArgs){
 if(request.method!=="POST"||request.headers.get("Origin")!==new URL(request.url).origin)return new Response("Not allowed",{status:403});
 const supabase=createClient(request);await supabase.auth.signOut({scope:"local"});return redirect("/",{headers:{"Set-Cookie":intentCookie(request,null)}});
}
export function loader(){return redirect("/app");}
