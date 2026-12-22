import { describe, expect, it } from "vitest"
import {
	CAMPFIRE,
	HAMMOCK,
	HERMIT_CRABS,
	HUT,
	ISLAND_RADIUS,
	outlineRadius,
	PALM_TREES,
	TREASURE_CHEST,
} from "./island-layout"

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

	it("has a few hermit crabs (AC1.2)", () => {
		expect(HERMIT_CRABS.length).toBeGreaterThanOrEqual(2)
	})

	it("hangs the hammock between two different palm trees, close enough to reach", () => {
		const [first, second] = HAMMOCK.between.map((index) => PALM_TREES[index])
		if (first === undefined || second === undefined) {
			throw new Error("The hammock hangs from a palm tree that does not exist.")
		}

		expect(first).not.toBe(second)
		const gap = Math.hypot(first.x - second.x, first.z - second.z)
		expect(gap).toBeGreaterThan(1.5)
		expect(gap).toBeLessThan(3)
	})

	it("leaves room around everything that stands on the sand", () => {
		// Half the width of each object, in scene units.
		const objects = [
			{ ...HUT, size: 1.3 },
			{ ...TREASURE_CHEST, size: 0.5 },
			{ ...CAMPFIRE, size: 0.5 },
			...PALM_TREES.map((tree) => ({ ...tree, size: 0.25 })),
			...HERMIT_CRABS.map((crab) => ({ ...crab, size: 0.25 })),
		]

		for (const [index, one] of objects.entries()) {
			for (const other of objects.slice(index + 1)) {
				const distance = Math.hypot(one.x - other.x, one.z - other.z)
				expect(distance).toBeGreaterThan(one.size + other.size)
			}
		}
	})

	it("puts everything on the beach", () => {
		for (const { x, z } of [
			HUT,
			TREASURE_CHEST,
			CAMPFIRE,
			...PALM_TREES,
			...HERMIT_CRABS,
		]) {
			const edge = outlineRadius(Math.atan2(z, x))
			expect(Math.hypot(x, z)).toBeLessThan(edge * 0.85)
		}
	})
})
