import { describe, expect, it, vi } from "vitest";
import { getCurrentUser } from "../../app/server/auth";
import { createClient } from "../../app/server/db/supabase/server";

vi.mock("../../app/server/db/supabase/server", () => ({ createClient: vi.fn() }));

describe("profile lookup", () => {
	it("embeds grants through the grantee, never an approver or revoker", async () => {
		const user = { id: "signed-in-user" };
		const profile = { id: user.id, role_grants: [{ role: "organizer", revoked_at: null }] };
		const single = vi.fn().mockResolvedValue({ data: profile, error: null });
		const eq = vi.fn(() => ({ single }));
		const select = vi.fn(() => ({ eq }));
		const from = vi.fn(() => ({ select }));
		vi.mocked(createClient).mockReturnValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user }, error: null }) }, from } as unknown as ReturnType<typeof createClient>);
		expect(await getCurrentUser(new Request("https://hyfe.example/app/me"))).toEqual({ user, profile, error: null });
		expect(from).toHaveBeenCalledWith("profiles");
		expect(select).toHaveBeenCalledWith(expect.stringContaining("role_grants!role_grants_user_id_fkey(role, revoked_at)"));
		expect(eq).toHaveBeenCalledWith("id", user.id);
	});
});
