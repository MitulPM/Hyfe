import { describe, it, expect } from "vitest";
import {
	createRubricSchema,
	updateRubricSchema,
	createRubricCriterionSchema,
	inviteJudgeSchema,
	acceptJudgeInviteSchema,
	declineJudgeInviteSchema,
	revokeJudgeInviteSchema,
	upsertScoreSchema,
	createScoreReviewSchema,
	generateEventReportSchema,
	publishEventReportSchema,
} from "../../app/server/commands/judging";

describe("createRubricSchema", () => {
	it("accepts a valid rubric", () => {
		const result = createRubricSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			name: "Overall Impact",
			description: "Main judging rubric",
			max_score: 100,
		});
		expect(result.success).toBe(true);
	});

	it("rejects empty name", () => {
		const result = createRubricSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			name: "",
		});
		expect(result.success).toBe(false);
	});

	it("rejects non-positive max_score", () => {
		const result = createRubricSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			name: "Rubric",
			max_score: 0,
		});
		expect(result.success).toBe(false);
	});

	it("defaults work", () => {
		const result = createRubricSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			name: "Rubric",
		});
		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.description).toBe("");
			expect(result.data.max_score).toBe(100);
		}
	});
});

describe("updateRubricSchema", () => {
	it("accepts partial updates with rubric_id", () => {
		const result = updateRubricSchema.safeParse({
			rubric_id: "660e8400-e29b-41d4-a716-446655440000",
			name: "Updated Name",
		});
		expect(result.success).toBe(true);
	});

	it("rejects missing rubric_id", () => {
		const result = updateRubricSchema.safeParse({
			name: "Updated Name",
		});
		expect(result.success).toBe(false);
	});
});

describe("createRubricCriterionSchema", () => {
	it("accepts a valid criterion", () => {
		const result = createRubricCriterionSchema.safeParse({
			rubric_id: "660e8400-e29b-41d4-a716-446655440000",
			name: "Innovation",
			weight: 2,
			max_points: 10,
			sort_order: 1,
		});
		expect(result.success).toBe(true);
	});

	it("rejects empty name", () => {
		const result = createRubricCriterionSchema.safeParse({
			rubric_id: "660e8400-e29b-41d4-a716-446655440000",
			name: "",
		});
		expect(result.success).toBe(false);
	});
});

describe("inviteJudgeSchema", () => {
	it("accepts a valid invite", () => {
		const result = inviteJudgeSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			invitee_id: "770e8400-e29b-41d4-a716-446655440000",
		});
		expect(result.success).toBe(true);
	});

	it("rejects non-UUID event_id", () => {
		const result = inviteJudgeSchema.safeParse({
			event_id: "not-a-uuid",
			invitee_id: "770e8400-e29b-41d4-a716-446655440000",
		});
		expect(result.success).toBe(false);
	});
});

describe("acceptJudgeInviteSchema / declineJudgeInviteSchema", () => {
	it("accepts valid accept", () => {
		const result = acceptJudgeInviteSchema.safeParse({
			invite_id: "880e8400-e29b-41d4-a716-446655440000",
			idempotency_key: "key-123",
		});
		expect(result.success).toBe(true);
	});

	it("accepts valid decline", () => {
		const result = declineJudgeInviteSchema.safeParse({
			invite_id: "880e8400-e29b-41d4-a716-446655440000",
			idempotency_key: "key-123",
		});
		expect(result.success).toBe(true);
	});

	it("rejects missing idempotency_key", () => {
		const result = acceptJudgeInviteSchema.safeParse({
			invite_id: "880e8400-e29b-41d4-a716-446655440000",
		});
		expect(result.success).toBe(false);
	});
});

describe("revokeJudgeInviteSchema", () => {
	it("accepts valid revoke", () => {
		const result = revokeJudgeInviteSchema.safeParse({
			invite_id: "880e8400-e29b-41d4-a716-446655440000",
		});
		expect(result.success).toBe(true);
	});

	it("rejects non-UUID", () => {
		const result = revokeJudgeInviteSchema.safeParse({
			invite_id: "not-a-uuid",
		});
		expect(result.success).toBe(false);
	});
});

describe("upsertScoreSchema", () => {
	it("accepts valid score", () => {
		const result = upsertScoreSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			submission_id: "660e8400-e29b-41d4-a716-446655440000",
			criterion_id: "770e8400-e29b-41d4-a716-446655440000",
			points: 8,
			notes: "Good work",
		});
		expect(result.success).toBe(true);
	});

	it("rejects negative points", () => {
		const result = upsertScoreSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			submission_id: "660e8400-e29b-41d4-a716-446655440000",
			criterion_id: "770e8400-e29b-41d4-a716-446655440000",
			points: -1,
		});
		expect(result.success).toBe(false);
	});
});

describe("createScoreReviewSchema", () => {
	it("accepts valid review", () => {
		const result = createScoreReviewSchema.safeParse({
			score_id: "990e8400-e29b-41d4-a716-446655440000",
			adjusted_points: 7,
			reason: "Adjusted for clarity",
		});
		expect(result.success).toBe(true);
	});

	it("rejects empty reason", () => {
		const result = createScoreReviewSchema.safeParse({
			score_id: "990e8400-e29b-41d4-a716-446655440000",
			adjusted_points: 7,
			reason: "",
		});
		expect(result.success).toBe(false);
	});
});

describe("generateEventReportSchema", () => {
	it("accepts valid report generation", () => {
		const result = generateEventReportSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			report_type: "final",
		});
		expect(result.success).toBe(true);
	});

	it("defaults to final", () => {
		const result = generateEventReportSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
		});
		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.report_type).toBe("final");
		}
	});
});

describe("publishEventReportSchema", () => {
	it("accepts valid report_id", () => {
		const result = publishEventReportSchema.safeParse({
			report_id: "990e8400-e29b-41d4-a716-446655440000",
		});
		expect(result.success).toBe(true);
	});

	it("rejects non-UUID", () => {
		const result = publishEventReportSchema.safeParse({
			report_id: "not-a-uuid",
		});
		expect(result.success).toBe(false);
	});
});
