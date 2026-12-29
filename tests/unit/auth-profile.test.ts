import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCurrentUser,requireAuth } from "../../app/server/auth";
import { createClient } from "../../app/server/db/supabase/server";

vi.mock("../../app/server/db/supabase/server", () => ({ createClient: vi.fn(),getVerifiedUser: (_request:Request,client:ReturnType<typeof createClient>)=>client.auth.getUser() }));
const request = new Request("https://hyfe.example/app/me");
const user = { id: "signed-in-user", user_metadata: { full_name: "  Sample User  " } };
const profile = { id: user.id, identity_kind:"student", adult_attestations:{adult_confirmed:true,policy_version:"adult-18-v1"},workspace_role_requests:[], role_grants: [], privacy_settings: { talent_visible: false, recruiter_contact_consent: false } };

function setup() {
	const getUser = vi.fn().mockResolvedValue({ data: { user }, error: null });
	const maybeSingle = vi.fn().mockResolvedValue({ data: profile, error: null });
	const eq = vi.fn(() => ({ maybeSingle }));
	const select = vi.fn(() => ({ eq }));
	const profileUpsert = vi.fn().mockResolvedValue({ error: null });
	const privacyUpsert = vi.fn().mockResolvedValue({ error: null });
	const from = vi.fn((table: string) => ({ select, upsert: table === "profiles" ? profileUpsert : privacyUpsert }));
	vi.mocked(createClient).mockReturnValue({ auth: { getUser }, from } as unknown as ReturnType<typeof createClient>);
	return { getUser, maybeSingle, eq, select, from, profileUpsert, privacyUpsert };
}

beforeEach(() => vi.clearAllMocks());

describe("profile lookup and onboarding", () => {
	it("uses the grantee FK and does not rewrite an existing profile or consent", async () => {
		const m = setup();
		expect(await getCurrentUser(request)).toEqual({ user, profile, error: null });
		expect(m.select).toHaveBeenCalledWith(expect.stringContaining("role_grants!role_grants_user_id_fkey(role, revoked_at)"));
		expect(m.eq).toHaveBeenCalledWith("id", user.id);
		expect(m.profileUpsert).not.toHaveBeenCalled();
		expect(m.privacyUpsert).not.toHaveBeenCalled();
	});
	it("creates the verified user's missing profile and private defaults without granting roles", async () => {
		const m = setup();
		m.maybeSingle.mockResolvedValueOnce({ data: null, error: null });
		expect(await getCurrentUser(request)).toEqual({ user, profile, error: null });
		expect(m.profileUpsert).toHaveBeenCalledWith({ id: user.id, display_name: "Sample User" }, { onConflict: "id", ignoreDuplicates: true });
		expect(m.privacyUpsert).toHaveBeenCalledWith({ user_id: user.id, talent_visible: false, recruiter_contact_consent: false }, { onConflict: "user_id", ignoreDuplicates: true });
		expect(m.maybeSingle).toHaveBeenCalledTimes(2);
	});
	it("recovers missing privacy settings without changing the existing profile", async () => {
		const m = setup();
		m.maybeSingle.mockResolvedValueOnce({ data: { ...profile, privacy_settings: null }, error: null });
		expect(await getCurrentUser(request)).toEqual({ user, profile, error: null });
		expect(m.profileUpsert).not.toHaveBeenCalled();
		expect(m.privacyUpsert).toHaveBeenCalledOnce();
	});
	it("never treats a database permission or query error as a missing profile", async () => {
		const m = setup();
		m.maybeSingle.mockResolvedValueOnce({ data: null, error: { message: "permission denied" } });
		expect(await getCurrentUser(request)).toEqual({ user, profile: null, error: "permission denied" });
		expect(m.profileUpsert).not.toHaveBeenCalled();
		expect(m.privacyUpsert).not.toHaveBeenCalled();
	});
	it("makes no database changes for an unauthenticated request", async () => {
		const m = setup();
		m.getUser.mockResolvedValueOnce({ data: { user: null }, error: null });
		expect(await getCurrentUser(request)).toEqual({ user: null, profile: null, error: "not_authenticated" });
		expect(m.from).not.toHaveBeenCalled();
	});
});

it("redirects an unauthenticated loader instead of returning an ignored redirect object", async () => {
 const m=setup();m.getUser.mockResolvedValueOnce({data:{user:null},error:null});
 await expect(requireAuth(request)).rejects.toMatchObject({status:302});
});

import {AsyncLocalStorage} from 'node:async_hooks';
import {installSupabaseRequestStorage,withSupabaseCookies,type CookieContext} from '../../app/server/db/supabase/cookies';
it('coalesces shell and child profile lookups only within a single GET request',async()=>{installSupabaseRequestStorage(new AsyncLocalStorage<CookieContext>());const m=setup();await withSupabaseCookies(request,async()=>{const [a,b]=await Promise.all([getCurrentUser(request),requireAuth(request.clone())]);expect(a).toEqual(b);return new Response('ok')});expect(m.getUser).toHaveBeenCalledTimes(1);expect(m.select).toHaveBeenCalledTimes(1);await withSupabaseCookies(request,async()=>{await getCurrentUser(request);return new Response('ok')});expect(m.getUser).toHaveBeenCalledTimes(2);});
