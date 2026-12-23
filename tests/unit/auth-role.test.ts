import { describe, it, expect } from "vitest";
import { hasRole, isOrganizer, isRecruiter, isSponsor, isOperator } from "../../app/server/auth";

describe("role helpers", () => {
	const baseProfile = {
		role_grants: [
			{ role: "organizer", revoked_at: null },
			{ role: "recruiter", revoked_at: "2026-01-01T00:00:00Z" },
		],
	} as any;

	it("hasRole returns true for active role", () => {
		expect(hasRole(baseProfile, "organizer")).toBe(true);
	});

	it("hasRole returns false for revoked role", () => {
		expect(hasRole(baseProfile, "recruiter")).toBe(false);
	});

	it("hasRole returns false for missing role", () => {
		expect(hasRole(baseProfile, "sponsor")).toBe(false);
	});

	it("hasRole returns false for null profile", () => {
		expect(hasRole(null, "organizer")).toBe(false);
	});

	it("isOrganizer returns true when organizer role active", () => {
		expect(isOrganizer(baseProfile)).toBe(true);
	});

	it("isRecruiter returns false when recruiter role revoked", () => {
		expect(isRecruiter(baseProfile)).toBe(false);
	});

	it("isSponsor returns false when no sponsor role", () => {
		expect(isSponsor(baseProfile)).toBe(false);
	});

	it("isOperator returns false when no operator role", () => {
		expect(isOperator(baseProfile)).toBe(false);
	});

	it("returns false for empty profile", () => {
		expect(hasRole({}, "organizer")).toBe(false);
		expect(isOrganizer({})).toBe(false);
	});
});
