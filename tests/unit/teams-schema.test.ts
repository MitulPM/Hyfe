import { describe, it, expect } from "vitest";
import {
	createTeamSchema,
	inviteToTeamSchema,
	acceptInviteSchema,
	declineInviteSchema,
	revokeInviteSchema,
	createTeamTaskSchema,
	completeTeamTaskSchema,
} from "../../app/server/commands/teams";

describe("createTeamSchema", () => {
	it("accepts a valid team", () => {
		const result = createTeamSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			name: "Team Nebula",
		});
		expect(result.success).toBe(true);
	});

	it("rejects empty name", () => {
		const result = createTeamSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			name: "",
		});
		expect(result.success).toBe(false);
	});

	it("rejects non-UUID event_id", () => {
		const result = createTeamSchema.safeParse({
			event_id: "not-a-uuid",
			name: "Team",
		});
		expect(result.success).toBe(false);
	});
});

describe("inviteToTeamSchema", () => {
	it("accepts a valid invite", () => {
		const result = inviteToTeamSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			team_id: "660e8400-e29b-41d4-a716-446655440000",
			invitee_id: "880e8400-e29b-41d4-a716-446655440000",
		});
		expect(result.success).toBe(true);
	});

	it("rejects invalid participant ID", () => {
		const result = inviteToTeamSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			team_id: "660e8400-e29b-41d4-a716-446655440000",
			invitee_id: "not-a-uuid",
		});
		expect(result.success).toBe(false);
	});
});

describe("acceptInviteSchema / declineInviteSchema", () => {
	it("accepts valid accept invite", () => {
		const result = acceptInviteSchema.safeParse({
			invite_id: "770e8400-e29b-41d4-a716-446655440000",
			idempotency_key: "key-123",
		});
		expect(result.success).toBe(true);
	});

	it("accepts valid decline invite", () => {
		const result = declineInviteSchema.safeParse({
			invite_id: "770e8400-e29b-41d4-a716-446655440000",
			idempotency_key: "key-123",
		});
		expect(result.success).toBe(true);
	});

	it("rejects missing idempotency_key", () => {
		const result = acceptInviteSchema.safeParse({
			invite_id: "770e8400-e29b-41d4-a716-446655440000",
		});
		expect(result.success).toBe(false);
	});
});

describe("revokeInviteSchema", () => {
	it("accepts valid revoke", () => {
		const result = revokeInviteSchema.safeParse({
			invite_id: "770e8400-e29b-41d4-a716-446655440000",
		});
		expect(result.success).toBe(true);
	});

	it("rejects non-UUID", () => {
		const result = revokeInviteSchema.safeParse({
			invite_id: "not-a-uuid",
		});
		expect(result.success).toBe(false);
	});
});

describe("createTeamTaskSchema", () => {
	it("accepts valid task", () => {
		const result = createTeamTaskSchema.safeParse({
			team_id: "660e8400-e29b-41d4-a716-446655440000",
			title: "Prepare slides",
		});
		expect(result.success).toBe(true);
	});

	it("rejects empty title", () => {
		const result = createTeamTaskSchema.safeParse({
			team_id: "660e8400-e29b-41d4-a716-446655440000",
			title: "",
		});
		expect(result.success).toBe(false);
	});

	it("accepts optional assignee_id", () => {
		const result = createTeamTaskSchema.safeParse({
			team_id: "660e8400-e29b-41d4-a716-446655440000",
			title: "Prepare slides",
			assignee_id: "880e8400-e29b-41d4-a716-446655440000",
		});
		expect(result.success).toBe(true);
	});
});

describe("completeTeamTaskSchema", () => {
	it("accepts valid task_id", () => {
		const result = completeTeamTaskSchema.safeParse({
			task_id: "990e8400-e29b-41d4-a716-446655440000",
		});
		expect(result.success).toBe(true);
	});

	it("rejects non-UUID", () => {
		const result = completeTeamTaskSchema.safeParse({
			task_id: "not-a-uuid",
		});
		expect(result.success).toBe(false);
	});
});
