import { describe, expect, it } from "vitest"
import { cameraAim } from "./camera-aim"

const DEGREE = Math.PI / 180

describe("cameraAim", () => {
	it("looks down 13.8 degrees at the starting height, as in spec 001", () => {
		expect(cameraAim(19.5 * DEGREE)).toBeCloseTo(13.8 * DEGREE, 9)
	})

	it("aims at the centre of the island from almost straight above (D12)", () => {
		expect(cameraAim(89 * DEGREE)).toBeCloseTo(89 * DEGREE, 6)
	})

	it("aims above the centre of the island at every lower height, and closer to it as the view rises", () => {
		let previous = cameraAim(5 * DEGREE)
		let previousGap = 5 * DEGREE - previous
		for (let degrees = 6; degrees < 89; degrees += 1) {
			const aim = cameraAim(degrees * DEGREE)
			const gap = degrees * DEGREE - aim
			expect(gap).toBeGreaterThan(0)
			expect(gap).toBeLessThanOrEqual(previousGap + 1e-12)
			expect(aim).toBeGreaterThan(previous)
			previous = aim
			previousGap = gap
		}
	})
})
