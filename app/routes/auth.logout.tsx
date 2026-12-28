import { redirect, type ActionFunctionArgs } from "react-router";
import { createClient } from "../server/db/supabase/server";
export async function action({request}:ActionFunctionArgs){
 if(request.method!=="POST"||request.headers.get("Origin")!==new URL(request.url).origin)return new Response("Not allowed",{status:403});
 const supabase=createClient(request);await supabase.auth.signOut({scope:"local"});return redirect("/");
}
export function loader(){return redirect("/app");}
