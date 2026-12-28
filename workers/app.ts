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
		return withSupabaseCookies(request, () => requestHandler(request, {
			cloudflare: { env, ctx },
		}));
	},
} satisfies ExportedHandler<Env>;
