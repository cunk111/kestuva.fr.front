import { describe, expect, it } from "vitest"
import { LAKE_LEVEL, VOLCANO, WATERFALL } from "./island-layout"
import { slopeDistance } from "./volcano-shape"
import { waterfallPath } from "./waterfall-shape"

const path = waterfallPath()

describe("waterfall", () => {
	it("starts high on the volcano, below the rim, and ends in the water of the lake (AC2.1)", () => {
		const start = path.at(0)
		const end = path.at(-1)

		expect(start?.y ?? 0).toBeGreaterThan(VOLCANO.topHeight * 0.6)
		expect(start?.y ?? 0).toBeLessThan(VOLCANO.topHeight * 0.9)
		expect(end?.y ?? 0).toBeLessThanOrEqual(LAKE_LEVEL)
		expect(end?.y ?? 0).toBeGreaterThan(LAKE_LEVEL - 0.2)
		expect(end?.x).toBeCloseTo(WATERFALL.to.x, 1)
		expect(end?.z).toBeCloseTo(WATERFALL.to.z, 1)
	})

	it("only goes down, and away from the volcano", () => {
		expect(path.length).toBeGreaterThan(5)
		const fromAxis = path.map(({ x, z }) =>
			Math.hypot(x - VOLCANO.x, z - VOLCANO.z),
		)
		for (const [index, point] of path.slice(1).entries()) {
			expect(point.y).toBeLessThan(path[index]?.y ?? 0)
			expect(fromAxis[index + 1]).toBeGreaterThanOrEqual(fromAxis[index] ?? 0)
		}
	})

	it("follows the slope: never inside the rock, never far from it", () => {
		expect(path).not.toHaveLength(0)
		for (const { x, y, z } of path) {
			const away = Math.hypot(x - VOLCANO.x, z - VOLCANO.z)
			const angle = Math.atan2(z - VOLCANO.z, x - VOLCANO.x)
			const gap = away - slopeDistance(angle, Math.max(y, LAKE_LEVEL))
			expect(gap).toBeGreaterThan(0.02)
			expect(gap).toBeLessThan(0.6)
		}
	})
})
