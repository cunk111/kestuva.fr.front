import { describe, expect, it } from "vitest"
import { HUT, ISLAND_RADIUS, outlineRadius, PALM_TREES } from "./island-layout"

const ANGLES = Array.from({ length: 360 }, (_, degrees) => {
	return (degrees * Math.PI) / 180
})

describe("island layout", () => {
	it("has an uneven outline that never goes past the radius of the island", () => {
		const radii = ANGLES.map(outlineRadius)

		expect(Math.max(...radii)).toBeLessThanOrEqual(ISLAND_RADIUS)
		expect(Math.min(...radii)).toBeGreaterThan(ISLAND_RADIUS * 0.6)
		expect(Math.max(...radii) - Math.min(...radii)).toBeGreaterThan(0.2)
	})

	it("closes its outline: a full turn comes back to the same radius", () => {
		expect(outlineRadius(2 * Math.PI)).toBeCloseTo(outlineRadius(0))
	})

	it("has a few palm trees (AC1.2)", () => {
		expect(PALM_TREES.length).toBeGreaterThanOrEqual(2)
	})

	it("puts the hut and every palm tree on the beach", () => {
		for (const { x, z } of [HUT, ...PALM_TREES]) {
			const edge = outlineRadius(Math.atan2(z, x))
			expect(Math.hypot(x, z)).toBeLessThan(edge * 0.85)
		}
	})
})
