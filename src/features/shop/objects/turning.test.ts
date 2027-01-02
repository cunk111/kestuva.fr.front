import { describe, expect, it } from "vitest"
import { stepOf } from "./turning"

describe("stepOf", () => {
	it("is the time between two pictures", () => {
		expect(stepOf(1 / 60)).toBe(1 / 60)
	})

	it("does not jump after a long wait, such as a pause or a hidden tab", () => {
		expect(stepOf(60)).toBe(stepOf(0.1))
	})
})
