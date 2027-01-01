import { describe, expect, it } from "vitest"
import { seaChestStoryAt } from "./chest-story"
import { LOOKS_DOWN } from "./studio"
import { TURN_PER_SECOND } from "./turning"

// Each twentieth of a second between two moments.
const between = (from: number, to: number) =>
	Array.from(
		{ length: Math.round((to - from) * 20) + 1 },
		(_, step) => from + step / 20,
	)

describe("seaChestStoryAt", () => {
	it("keeps the Product hidden until the lid opens (AC1.1)", () => {
		for (const time of between(0, 0.95)) {
			const { product, lidAngle } = seaChestStoryAt(time)
			expect(product.isVisible).toBe(false)
			// Closed, or rattling a little.
			expect(Math.abs(lidAngle)).toBeLessThan(0.1)
		}
	})

	it("starts with a closed Sea chest that floats, like the still picture (AC1.4)", () => {
		const { chest, lidAngle } = seaChestStoryAt(0)

		expect(chest.isVisible).toBe(true)
		// Lower than the middle, on the sea.
		expect(chest.y).toBeLessThan(-0.5)
		expect(chest.y).toBeGreaterThan(-0.9)
		expect(lidAngle).toBeCloseTo(0, 5)
	})

	it("shakes the Sea chest, then opens it (AC1.1)", () => {
		const turns = between(0.35, 0.95).map(
			(time) => seaChestStoryAt(time).chest.rotation[1],
		)
		expect(Math.max(...turns) - Math.min(...turns)).toBeGreaterThan(0.05)

		expect(seaChestStoryAt(1.5).lidAngle).toBeLessThan(-1.5)
	})

	it("brings the Product out of the chest, above its place, then to the middle of the Porthole (AC1.1)", () => {
		const start = seaChestStoryAt(1.15).product
		expect(start.isVisible).toBe(true)
		expect(start.scale).toBeLessThan(0.5)
		expect(start.y).toBeLessThan(-0.4)

		expect(seaChestStoryAt(1.8).product.y).toBeGreaterThan(0.1)

		const end = seaChestStoryAt(3).product
		expect(end.isVisible).toBe(true)
		expect(end.scale).toBeCloseTo(1, 5)
		expect(end.y).toBeCloseTo(0, 5)
	})

	it("lets the Product leave the water during its jump only", () => {
		expect(seaChestStoryAt(1.3).isProductBehindSea).toBe(true)
		expect(seaChestStoryAt(2.15).isProductBehindSea).toBe(false)
	})

	it("sinks the Sea chest, which never comes back (AC1.2)", () => {
		expect(seaChestStoryAt(2.3).chest.y).toBeLessThan(
			seaChestStoryAt(1.7).chest.y,
		)

		for (const time of [2.7, 3, 10, 60, 3600]) {
			expect(seaChestStoryAt(time).chest.isVisible).toBe(false)
			expect(seaChestStoryAt(time).product.isVisible).toBe(true)
		}
	})

	it("turns the Product fast, then as slowly as in spec 010 (AC1.1)", () => {
		const speedAt = (time: number) =>
			(seaChestStoryAt(time + 0.05).product.rotation[1] -
				seaChestStoryAt(time).product.rotation[1]) /
			0.05

		expect(speedAt(1.2)).toBeGreaterThan(10 * TURN_PER_SECOND)
		expect(speedAt(2.6)).toBeCloseTo(TURN_PER_SECOND, 5)
		expect(speedAt(100)).toBeCloseTo(TURN_PER_SECOND, 5)
		// Seen from a little above, like the still picture.
		expect(seaChestStoryAt(3).product.rotation[0]).toBe(LOOKS_DOWN)
	})
})
