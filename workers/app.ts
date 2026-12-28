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
   const response=await requestHandler(request,{cloudflare:{env,ctx}});
   const {pathname}=new URL(request.url);
   const isPublicDocument=["/","/login","/events","/jobs","/privacy","/terms","/support","/event/sponsors"].includes(pathname)||(/^\/events\/[^/]+$/.test(pathname)&&pathname!=="/events/create");
   // Route-data responses and all authenticated/account-related documents remain uncacheable.
   if(request.method!=="GET"||!isPublicDocument||request.headers.get("Cookie")?.includes("auth-token")){
    const headers=new Headers(response.headers);headers.set("Cache-Control","private, no-store, max-age=0");return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
   }
   return response;
  });
	},
} satisfies ExportedHandler<Env>;
