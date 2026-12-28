import { createServerClient } from "@supabase/ssr";
import { supabaseCookieMethods,requestRead } from "./cookies";

// Publishable keys only; permissions remain enforced by Supabase RLS.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ?? "";

const clientKey=Symbol("supabase-client");
const userKey=Symbol("supabase-verified-user");
export function createClient(request: Request) {
 return requestRead(request,clientKey,()=>createServerClient(SUPABASE_URL,SUPABASE_ANON_KEY,{cookies:supabaseCookieMethods(request)}));
}
/** Verified Auth server response, never getSession or unverified JWT claims. */
export function getVerifiedUser(request:Request,client=createClient(request)){
 return requestRead(request,userKey,()=>client.auth.getUser());
}
