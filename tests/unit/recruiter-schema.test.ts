import { describe, it, expect } from "vitest";
import {
	createRecruiterProfileSchema,
	updateRecruiterProfileSchema,
	scheduleInterviewSchema,
	cancelInterviewSchema,
	createJobPostingSchema,
	updateJobPostingSchema,
	updatePipelineStageSchema,
} from "../../app/server/commands/recruiter";

describe("createRecruiterProfileSchema", () => {
	it("accepts a valid recruiter profile", () => {
		const result = createRecruiterProfileSchema.safeParse({
			company_name: "Acme Corp",
			company_website: "https://acme.com",
			company_size: "51-200",
			industry: "Technology",
			bio: "We build great products",
			hiring_intent: "Looking for engineers",
		});
		expect(result.success).toBe(true);
	});

	it("rejects empty company name", () => {
		const result = createRecruiterProfileSchema.safeParse({
			company_name: "",
		});
		expect(result.success).toBe(false);
	});

	it("rejects invalid URL", () => {
		const result = createRecruiterProfileSchema.safeParse({
			company_name: "Acme Corp",
			company_website: "not-a-url",
		});
		expect(result.success).toBe(false);
	});

	it("defaults work", () => {
		const result = createRecruiterProfileSchema.safeParse({
			company_name: "Acme Corp",
		});
		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.company_website).toBe("");
			expect(result.data.company_size).toBe("");
			expect(result.data.industry).toBe("");
			expect(result.data.bio).toBe("");
			expect(result.data.hiring_intent).toBe("");
		}
	});
});

describe("updateRecruiterProfileSchema", () => {
	it("accepts partial updates", () => {
		const result = updateRecruiterProfileSchema.safeParse({ company_name: "New Name" });
		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.company_name).toBe("New Name");
		}
	});

	it("rejects empty company_name when provided", () => {
		const result = updateRecruiterProfileSchema.safeParse({ company_name: "" });
		expect(result.success).toBe(false);
	});
});

describe("scheduleInterviewSchema", () => {
	it("accepts a valid interview", () => {
		const result = scheduleInterviewSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			participant_id: "660e8400-e29b-41d4-a716-446655440000",
			scheduled_at: "2026-12-25T10:00:00Z",
			duration_minutes: 30,
			meeting_link: "https://meet.example.com",
		});
		expect(result.success).toBe(true);
	});

	it("rejects non-UUID event_id", () => {
		const result = scheduleInterviewSchema.safeParse({
			event_id: "not-a-uuid",
			participant_id: "660e8400-e29b-41d4-a716-446655440000",
			scheduled_at: "2026-12-25T10:00:00Z",
		});
		expect(result.success).toBe(false);
	});

	it("defaults duration_minutes to 30", () => {
		const result = scheduleInterviewSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			participant_id: "660e8400-e29b-41d4-a716-446655440000",
			scheduled_at: "2026-12-25T10:00:00Z",
		});
		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.duration_minutes).toBe(30);
		}
	});
});

describe("cancelInterviewSchema", () => {
	it("accepts a valid interview_id", () => {
		const result = cancelInterviewSchema.safeParse({
			interview_id: "770e8400-e29b-41d4-a716-446655440000",
		});
		expect(result.success).toBe(true);
	});

	it("rejects non-UUID", () => {
		const result = cancelInterviewSchema.safeParse({
			interview_id: "not-a-uuid",
		});
		expect(result.success).toBe(false);
	});
});

describe("createJobPostingSchema", () => {
	it("accepts a valid job posting", () => {
		const result = createJobPostingSchema.safeParse({
			title: "Senior Engineer",
			description: "We are hiring...",
			location: "San Francisco",
			remote_allowed: true,
			employment_type: "full_time",
			salary_min: 120000,
			salary_max: 180000,
			currency: "USD",
			equity_offered: true,
			visa_sponsorship: false,
		});
		expect(result.success).toBe(true);
	});

	it("rejects empty title", () => {
		const result = createJobPostingSchema.safeParse({
			title: "",
			description: "Description",
		});
		expect(result.success).toBe(false);
	});

	it("rejects empty description", () => {
		const result = createJobPostingSchema.safeParse({
			title: "Title",
			description: "",
		});
		expect(result.success).toBe(false);
	});

	it("defaults work", () => {
		const result = createJobPostingSchema.safeParse({
			title: "Title",
			description: "Description",
		});
		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.remote_allowed).toBe(false);
			expect(result.data.employment_type).toBe("full_time");
			expect(result.data.currency).toBe("USD");
			expect(result.data.equity_offered).toBe(false);
			expect(result.data.visa_sponsorship).toBe(false);
		}
	});
});

describe("updateJobPostingSchema", () => {
	it("accepts partial updates", () => {
		const result = updateJobPostingSchema.safeParse({ title: "New Title" });
		expect(result.success).toBe(true);
	});

	it("rejects empty title when provided", () => {
		const result = updateJobPostingSchema.safeParse({ title: "" });
		expect(result.success).toBe(false);
	});
});

describe("updatePipelineStageSchema", () => {
	it("accepts a valid stage update", () => {
		const result = updatePipelineStageSchema.safeParse({
			interview_id: "770e8400-e29b-41d4-a716-446655440000",
			stage: "technical",
			score: 85,
			feedback: "Good candidate",
		});
		expect(result.success).toBe(true);
	});

	it("rejects invalid stage", () => {
		const result = updatePipelineStageSchema.safeParse({
			interview_id: "770e8400-e29b-41d4-a716-446655440000",
			stage: "invalid_stage",
		});
		expect(result.success).toBe(false);
	});

	it("rejects score out of range", () => {
		const result = updatePipelineStageSchema.safeParse({
			interview_id: "770e8400-e29b-41d4-a716-446655440000",
			stage: "technical",
			score: 150,
		});
		expect(result.success).toBe(false);
	});

	it("accepts optional fields", () => {
		const result = updatePipelineStageSchema.safeParse({
			interview_id: "770e8400-e29b-41d4-a716-446655440000",
			stage: "technical",
		});
		expect(result.success).toBe(true);
	});
});
