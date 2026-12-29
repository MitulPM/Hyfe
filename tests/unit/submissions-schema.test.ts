import { describe, it, expect } from "vitest";
import {
	createSubmissionSchema,
	submitSubmissionSchema,
	createAnnouncementSchema,
	createConversationSchema,
	createMessageSchema,
	markNotificationReadSchema,
} from "../../app/server/commands/submissions";

describe("createSubmissionSchema", () => {
	it("accepts a valid submission", () => {
		const result = createSubmissionSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			team_id: "660e8400-e29b-41d4-a716-446655440000",
			title: "Project Nebula",
			description: "A hackathon project",
			repo_url: "https://github.com/team/repo",
			demo_url: "https://demo.example.com",
		});
		expect(result.success).toBe(true);
	});

	it("rejects empty title", () => {
		const result = createSubmissionSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			team_id: "660e8400-e29b-41d4-a716-446655440000",
			title: "",
		});
		expect(result.success).toBe(false);
	});

	it("rejects invalid URLs", () => {
		const result = createSubmissionSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			team_id: "660e8400-e29b-41d4-a716-446655440000",
			title: "Project",
			repo_url: "not-a-url",
		});
		expect(result.success).toBe(false);
	});

	it("defaults work", () => {
		const result = createSubmissionSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			team_id: "660e8400-e29b-41d4-a716-446655440000",
			title: "Project",
		});
		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.description).toBe("");
			expect(result.data.repo_url).toBe("");
			expect(result.data.demo_url).toBe("");
		}
	});
});

describe("submitSubmissionSchema", () => {
	it("accepts valid submission_id", () => {
		const result = submitSubmissionSchema.safeParse({
			submission_id: "770e8400-e29b-41d4-a716-446655440000",
		});
		expect(result.success).toBe(true);
	});

	it("rejects non-UUID", () => {
		const result = submitSubmissionSchema.safeParse({
			submission_id: "not-a-uuid",
		});
		expect(result.success).toBe(false);
	});
});

describe("createAnnouncementSchema", () => {
	it("accepts valid announcement", () => {
		const result = createAnnouncementSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			title: "Important update",
			body: "Please read the new rules.",
		});
		expect(result.success).toBe(true);
	});

	it("rejects empty title", () => {
		const result = createAnnouncementSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			title: "",
			body: "Body",
		});
		expect(result.success).toBe(false);
	});

	it("rejects empty body", () => {
		const result = createAnnouncementSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			title: "Title",
			body: "",
		});
		expect(result.success).toBe(false);
	});
});

describe("createConversationSchema", () => {
	it("accepts valid conversation", () => {
		const result = createConversationSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			type: "direct",
			participant_ids: ["660e8400-e29b-41d4-a716-446655440000"],
		});
		expect(result.success).toBe(true);
	});

	it("rejects empty participants", () => {
		const result = createConversationSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			type: "direct",
			participant_ids: [],
		});
		expect(result.success).toBe(false);
	});

	it("defaults to direct type", () => {
		const result = createConversationSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
			participant_ids: ["660e8400-e29b-41d4-a716-446655440000"],
		});
		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.type).toBe("direct");
		}
	});
});

describe("createMessageSchema", () => {
	it("accepts valid message", () => {
		const result = createMessageSchema.safeParse({
			conversation_id: "770e8400-e29b-41d4-a716-446655440000",
			body: "Hello team!",
		});
		expect(result.success).toBe(true);
	});

	it("rejects empty body", () => {
		const result = createMessageSchema.safeParse({
			conversation_id: "770e8400-e29b-41d4-a716-446655440000",
			body: "",
		});
		expect(result.success).toBe(false);
	});
});

describe("markNotificationReadSchema", () => {
	it("accepts valid notification_id", () => {
		const result = markNotificationReadSchema.safeParse({
			notification_id: "880e8400-e29b-41d4-a716-446655440000",
		});
		expect(result.success).toBe(true);
	});

	it("rejects non-UUID", () => {
		const result = markNotificationReadSchema.safeParse({
			notification_id: "not-a-uuid",
		});
		expect(result.success).toBe(false);
	});
});

describe("project links",()=>{
 it("rejects non-web URL schemes and whitespace-only titles",()=>{
 const common={event_id:"00000000-0000-4000-8000-000000000001",team_id:"00000000-0000-4000-8000-000000000002",title:"A project"};
 expect(createSubmissionSchema.safeParse({...common,repo_url:"javascript:alert(1)"}).success).toBe(false);
 expect(createSubmissionSchema.safeParse({...common,title:"  "}).success).toBe(false);
 expect(createSubmissionSchema.safeParse({...common,repo_url:"https://example.test/project"}).success).toBe(true);
 });
});
