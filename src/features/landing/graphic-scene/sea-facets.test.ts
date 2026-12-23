import { describe, expect, it } from "vitest"
import { ISLAND_RADIUS, outlineRadius } from "./island-layout"
import { buildSeaFacets, type Point, SEA_RADIUS } from "./sea-facets"

const distanceToCentre = ({ x, z }: Point) => Math.hypot(x, z)

const name = ({ x, y, z }: Point) => `${x},${y},${z}`

describe("sea facets", () => {
	const facets = buildSeaFacets()

	it("make a sea of at most 10,000 triangles (D16)", () => {
		expect(facets.length).toBeGreaterThan(1_000)
		expect(facets.length).toBeLessThanOrEqual(10_000)
	})

	it("leave no gap from the shore to the horizon", () => {
		const facetsPerEdge = new Map<string, { count: number; ends: Point[] }>()
		for (const [a, b, c] of facets) {
			for (const ends of [
				[a, b],
				[b, c],
				[c, a],
			]) {
				const key = ends.map(name).sort().join(" ")
				const count = facetsPerEdge.get(key)?.count ?? 0
				facetsPerEdge.set(key, { count: count + 1, ends })
			}
		}
		const edges = [...facetsPerEdge.values()]
		// An edge that belongs to one facet only is on the border of the sea.
		const borderPoints = edges
			.filter(({ count }) => count === 1)
			.flatMap(({ ends }) => ends)
		const shoreline = borderPoints.filter(
			(point) => distanceToCentre(point) < SEA_RADIUS / 2,
		)
		const horizon = borderPoints.filter(
			(point) => distanceToCentre(point) >= SEA_RADIUS / 2,
		)

		expect(edges.every(({ count }) => count <= 2)).toBe(true)
		expect(shoreline.length).toBeGreaterThan(0)
		for (const point of shoreline) {
			// Under the sand, so that the beach hides the border.
			expect(distanceToCentre(point)).toBeLessThan(
				outlineRadius(Math.atan2(point.z, point.x)),
			)
		}
		expect(horizon.length).toBeGreaterThan(0)
		for (const point of horizon) {
			expect(distanceToCentre(point)).toBeGreaterThanOrEqual(SEA_RADIUS)
		}
	})

	it("all face the sky, so that none is folded over another", () => {
		expect(facets).not.toHaveLength(0)
		for (const [a, b, c] of facets) {
			const facing = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z)
			expect(facing).toBeGreaterThan(0)
		}
	})

	it("stay flat along the shore, so that no wave rises onto the beach", () => {
		const nearShore = facets
			.flat()
			.filter(
				(point) =>
					distanceToCentre(point) <
					outlineRadius(Math.atan2(point.z, point.x)) + 0.4,
			)

		expect(nearShore).not.toHaveLength(0)
		for (const { y } of nearShore) {
			expect(y).toBe(0)
		}
	})

	it("make waves in open water", () => {
		const heights = facets
			.flat()
			.filter((point) => distanceToCentre(point) > ISLAND_RADIUS * 2)
			.map(({ y }) => y)

		expect(Math.max(...heights)).toBeGreaterThan(0.05)
		expect(Math.min(...heights)).toBeLessThan(-0.05)
	})

	it("are larger towards the horizon", () => {
		const widths = facets.map(([a, b]) => Math.hypot(a.x - b.x, a.z - b.z))
		const isNear = facets.map(([a]) => distanceToCentre(a) < ISLAND_RADIUS * 2)
		const nearIsland = widths.filter((_, index) => isNear[index])
		const farAway = widths.filter((_, index) => !isNear[index])

		// The camera moves away in proportion to the island, so this is a size on the screen.
		expect(Math.max(...nearIsland)).toBeLessThan(ISLAND_RADIUS * 0.4)
		expect(Math.max(...farAway)).toBeGreaterThan(20)
	})
})
