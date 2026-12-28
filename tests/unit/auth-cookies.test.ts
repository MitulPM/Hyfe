import { describe, expect, it } from "vitest";
import { AsyncLocalStorage } from "node:async_hooks";
import { supabaseCookieMethods, withSupabaseCookies, installSupabaseRequestStorage, type CookieContext } from "../../app/server/db/supabase/cookies";

installSupabaseRequestStorage(new AsyncLocalStorage<CookieContext>());

const request = (cookie = "") => new Request("https://hyfe.example/auth/login", { headers: { Cookie: cookie } });

describe("Supabase Worker auth cookies", () => {
	it("passes incoming cookies and preserves every outgoing cookie on redirects", async () => {
		const req = request("session=existing");
		const response = await withSupabaseCookies(req, async () => {
			const methods = supabaseCookieMethods(req);
			expect(await methods.getAll()).toEqual([{ name: "session", value: "existing" }]);
			await methods.setAll!([
				{ name: "verifier", value: "pkce", options: { path: "/" } },
				{ name: "session", value: "next", options: { path: "/" } },
			], { Expires: "0" });
			expect(await methods.getAll()).toContainEqual({ name: "session", value: "next" });
			return new Response(null, { status: 302, headers: { Location: "https://example.test/oauth" } });
		});
		expect(response.status).toBe(302);
		expect(response.headers.get("Location")).toBe("https://example.test/oauth");
		expect(response.headers.getSetCookie()).toHaveLength(2);
		expect(response.headers.getSetCookie()[0]).toMatch(/verifier=pkce.*HttpOnly.*Secure.*SameSite=Lax/i);
		expect(response.headers.get("Cache-Control")).toContain("no-store");
		expect(response.headers.get("Expires")).toBe("0");
	});

	it("isolates concurrently handled requests and preserves a removal", async () => {
		const a = request("session=a"), b = request("session=b");
		const [first, second] = await Promise.all([
			withSupabaseCookies(a, async () => {
				const m = supabaseCookieMethods(a);
				await Promise.resolve();
				expect(await m.getAll()).toEqual([{ name: "session", value: "a" }]);
				await m.setAll!([{ name: "session", value: "", options: { path: "/", maxAge: 0 } }], {});
				expect(await m.getAll()).toEqual([]);
				return new Response("a");
			}),
			withSupabaseCookies(b, async () => {
				const m = supabaseCookieMethods(b);
				expect(await m.getAll()).toEqual([{ name: "session", value: "b" }]);
				return new Response("b");
			}),
		]);
		expect(first.headers.getSetCookie()[0]).toContain("Max-Age=0");
		expect(second.headers.getSetCookie()).toEqual([]);
	});
});
