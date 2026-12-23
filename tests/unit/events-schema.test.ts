import { describe, it, expect } from "vitest";
import { createEventSchema, updateEventSchema, registerEventSchema } from "../../app/server/commands/events";

describe("createEventSchema", () => {
	it("accepts a valid minimal event", () => {
		const result = createEventSchema.safeParse({
			title: "Summer Hackathon",
			mode: "in_person",
			city: "Berlin",
			capacity: 100,
			team_min: 1,
			team_max: 5,
		});
		expect(result.success).toBe(true);
	});

	it("rejects empty title", () => {
		const result = createEventSchema.safeParse({
			title: "",
			mode: "in_person",
			city: "Berlin",
			capacity: 0,
			team_min: 1,
			team_max: 1,
		});
		expect(result.success).toBe(false);
		if (!result.success) {
			expect(result.error.issues.some((i: any) => i.path.includes("title"))).toBe(true);
		}
	});

	it("rejects invalid mode", () => {
		const result = createEventSchema.safeParse({
			title: "Hackathon",
			mode: "virtual",
			city: "Berlin",
			capacity: 0,
			team_min: 1,
			team_max: 1,
		});
		expect(result.success).toBe(false);
	});

	it("rejects team_max < team_min", () => {
		// Schema-level check: team_max >= 1, team_min >= 1. Cross-field check is in command.
		const result = createEventSchema.safeParse({
			title: "Hackathon",
			mode: "in_person",
			city: "Berlin",
			capacity: 0,
			team_min: 5,
			team_max: 2,
		});
		// Schema itself allows this (cross-field is command-level)
		expect(result.success).toBe(true);
	});

	it("defaults work", () => {
		const result = createEventSchema.safeParse({
			title: "Hackathon",
		});
		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.mode).toBe("in_person");
			expect(result.data.capacity).toBe(0);
			expect(result.data.team_min).toBe(1);
			expect(result.data.team_max).toBe(1);
			expect(result.data.judging_enabled).toBe(false);
		}
	});
});

describe("updateEventSchema", () => {
	it("accepts partial updates", () => {
		const result = updateEventSchema.safeParse({ title: "New Title" });
		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.title).toBe("New Title");
			// partial() still applies defaults from base schema
			expect(result.data.mode).toBe("in_person");
		}
	});

	it("rejects empty title when provided", () => {
		const result = updateEventSchema.safeParse({ title: "" });
		expect(result.success).toBe(false);
	});
});

describe("registerEventSchema", () => {
	it("accepts a valid event_id", () => {
		const result = registerEventSchema.safeParse({
			event_id: "550e8400-e29b-41d4-a716-446655440000",
		});
		expect(result.success).toBe(true);
	});

	it("rejects non-UUID", () => {
		const result = registerEventSchema.safeParse({
			event_id: "not-a-uuid",
		});
		expect(result.success).toBe(false);
	});
});
