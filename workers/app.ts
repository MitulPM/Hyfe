import { getCurrentUser } from "../app/server/auth";
import { accountFromProfile } from "../app/server/auth/workspace";
import { createRequestHandler } from "react-router";
import { AsyncLocalStorage } from "node:async_hooks";
import { installSupabaseRequestStorage, withSupabaseCookies, type CookieContext } from "../app/server/db/supabase/cookies";

installSupabaseRequestStorage(new AsyncLocalStorage<CookieContext>());

declare module "react-router" {
	export interface AppLoadContext {
		cloudflare: {
			env: Env;
			ctx: ExecutionContext;
		};
	}
}

const requestHandler = createRequestHandler(
	() => import("virtual:react-router/server-build"),
	import.meta.env.MODE,
);

export default {
	fetch(request, env, ctx) {
		return withSupabaseCookies(request, async()=>{
   const {pathname,origin}=new URL(request.url);
   const routePath=pathname.replace(/\.data$/,"");
   if(!["GET","HEAD","OPTIONS"].includes(request.method)&&routePath!=="/auth/logout"&&routePath!=="/onboarding"){
    if(request.headers.get("Origin")!==origin)return Response.json({error:"Invalid request origin"},{status:403,headers:{"Cache-Control":"private, no-store"}});
    const auth=await getCurrentUser(request);if(!auth.user)return Response.json({error:"Sign in required"},{status:401,headers:{"Cache-Control":"private, no-store"}});
    if(!auth.profile||!accountFromProfile(auth.profile).adultAttested)return Response.json({error:"Adult confirmation required"},{status:403,headers:{"Cache-Control":"private, no-store"}});
   }
   const response=await requestHandler(request,{cloudflare:{env,ctx}});
   const isPublicDocument=["/","/login","/events","/jobs","/privacy","/terms","/support","/event/sponsors"].includes(pathname)||(/^\/events\/[^/]+$/.test(pathname)&&pathname!=="/events/create");
   // Route-data responses and all authenticated/account-related documents remain uncacheable.
   if(request.method!=="GET"||!isPublicDocument||request.headers.get("Cookie")?.includes("auth-token")){
    const headers=new Headers(response.headers);headers.set("Cache-Control","private, no-store, max-age=0");return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
   }
   return response;
  });
	},
} satisfies ExportedHandler<Env>;
