import { describe, expect, it } from "vitest"
import { STARTING_VIEW } from "../view-angle"
import { groundHeight, VOLCANO, WATERFALL } from "./island-layout"
import {
	buildVolcanoFacets,
	CRATER_RADIUS,
	LAVA_HEIGHT,
	slopeDistance,
} from "./volcano-shape"

const facets = buildVolcanoFacets()
const points = facets.flat()
// Everything is measured from the axis of the volcano.
const fromAxis = ({ x, z }: { x: number; z: number }) => Math.hypot(x, z)
const outside = facets.filter((facet) =>
	facet.every((point) => fromAxis(point) >= CRATER_RADIUS),
)

describe("volcano", () => {
	it("stands on its circle of the layout and reaches its height, no higher (plan 003, D5)", () => {
		const foot = Math.max(...points.map(fromAxis))
		const top = Math.max(...points.map(({ y }) => y))

		expect(foot).toBeLessThanOrEqual(VOLCANO.radius)
		expect(foot).toBeGreaterThan(VOLCANO.radius * 0.9)
		expect(top).toBeLessThanOrEqual(VOLCANO.topHeight)
		expect(top).toBeGreaterThan(VOLCANO.topHeight * 0.95)
	})

	it("starts under the sand all around, so that no gap shows at its foot", () => {
		const lowest = Math.min(...points.map(({ y }) => y))
		const foot = points.filter(({ y }) => y === lowest)

		expect(foot).not.toHaveLength(0)
		for (const point of foot) {
			const place = { x: VOLCANO.x + point.x, z: VOLCANO.z + point.z }
			expect(point.y).toBeLessThan(groundHeight(place))
		}
	})

	it("gets narrower towards the top, all around", () => {
		const widest = (from: number, to: number) =>
			Math.max(...points.filter(({ y }) => y >= from && y < to).map(fromAxis))

		expect(widest(2, 4)).toBeLessThan(widest(0, 2))
		expect(widest(4, 6)).toBeLessThan(widest(2, 4))
		expect(widest(6, 8)).toBeLessThan(widest(4, 6))
	})

	it("has slopes that face outwards, so that none is see-through", () => {
		expect(outside).not.toHaveLength(0)
		for (const [a, b, c] of outside) {
			const normalX = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y)
			const normalZ = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
			const middleX = a.x + b.x + c.x
			const middleZ = a.z + b.z + c.z
			expect(normalX * middleX + normalZ * middleZ).toBeGreaterThan(0)
		}
	})

	it("shows more than half of its lava in the starting view, from every side (AC1.3)", () => {
		// The rim nearest to the viewer hides what lies just behind it.
		const rim = Math.max(...points.map(({ y }) => y))
		const hidden = (rim - LAVA_HEIGHT) / Math.tan(STARTING_VIEW.height)

		expect(LAVA_HEIGHT).toBeLessThan(rim)
		expect(hidden).toBeLessThan(CRATER_RADIUS)
	})

	it("knows how far its slope is, in every direction and at every height", () => {
		const corner = outside
			.flat()
			.find(({ y }) => y > 2 && y < VOLCANO.topHeight / 2)
		if (corner === undefined) {
			throw new Error("The volcano has no point halfway up.")
		}

		const angle = Math.atan2(corner.z, corner.x)
		expect(slopeDistance(angle, corner.y)).toBeCloseTo(fromAxis(corner), 3)
		expect(slopeDistance(1, 5)).toBeLessThan(slopeDistance(1, 1))
	})

	it("has a groove where the water runs, as if the waterfall had dug it", () => {
		const angle = Math.atan2(
			WATERFALL.to.z - VOLCANO.z,
			WATERFALL.to.x - VOLCANO.x,
		)
		for (const height of [1, 2, 3, 4]) {
			const bottom = slopeDistance(angle, height)
			expect(slopeDistance(angle - 0.27, height)).toBeGreaterThan(bottom + 0.2)
			expect(slopeDistance(angle + 0.27, height)).toBeGreaterThan(bottom + 0.2)
		}
	})
})
