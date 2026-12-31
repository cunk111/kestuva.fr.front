import { describe, expect, it } from "vitest"
import { turnFrom } from "./turning"

describe("turnFrom", () => {
	it("turns once in 12 seconds (AC3.4, D21)", () => {
		let angle = 0
		for (let picture = 0; picture < 12 * 60; picture += 1) {
			angle = turnFrom(angle, 1 / 60)
		}

		expect(angle).toBeCloseTo(2 * Math.PI, 5)
	})

	it("does not jump after a long wait, such as a pause or a hidden tab", () => {
		const oneTenth = turnFrom(1, 0.1)

		expect(oneTenth).toBeGreaterThan(1)
		expect(turnFrom(1, 60)).toBe(oneTenth)
	})
})
