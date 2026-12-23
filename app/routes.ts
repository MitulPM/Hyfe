import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
	index("routes/index.tsx"),
	route("auth/login", "routes/auth.login.tsx"),
	route("auth/callback", "routes/auth.callback.tsx"),
	route("app/me", "routes/app.me.tsx"),
	route("events", "routes/events.tsx"),
	route("events/create", "routes/events.create.tsx"),
	route("events/$slug", "routes/events.$slug.tsx"),
	route("privacy", "routes/privacy.tsx"),
	route("terms", "routes/terms.tsx"),
	route("support", "routes/support.tsx"),
] satisfies RouteConfig;
