import { describe, expect, it } from "vitest"
import { emptyChestStoryAt, seaChestStoryAt } from "./chest-story"
import { LOOKS_DOWN } from "./studio"
import { STARTING_ANGLE, TURN_PER_SECOND } from "./turning"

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
		// Once in 12 seconds (plan 010, D21).
		expect(TURN_PER_SECOND * 12).toBeCloseTo(2 * Math.PI, 5)
		// Seen from a little above, like the still picture.
		expect(seaChestStoryAt(3).product.rotation[0]).toBe(LOOKS_DOWN)
	})
})

describe("emptyChestStoryAt", () => {
	it("starts closed, shakes, then opens (AC1.4, AC2.1)", () => {
		expect(emptyChestStoryAt(0).lidAngle).toBeCloseTo(0, 5)

		const turns = between(0.35, 0.95).map(
			(time) => emptyChestStoryAt(time).chest.rotation[1],
		)
		expect(Math.max(...turns) - Math.min(...turns)).toBeGreaterThan(0.05)

		expect(emptyChestStoryAt(1.5).lidAngle).toBeLessThan(-1.5)
	})

	it("keeps the chest in its place (AC2.1)", () => {
		const start = emptyChestStoryAt(0).chest
		for (const time of between(0, 20)) {
			const { chest } = emptyChestStoryAt(time)
			expect(chest.isVisible).toBe(true)
			expect(chest.x).toBe(0)
			// It only hops when its lid opens.
			expect(Math.abs(chest.y - start.y)).toBeLessThan(0.1)
		}
		expect(emptyChestStoryAt(20).chest.y).toBeCloseTo(start.y, 5)
		expect(emptyChestStoryAt(20).chest.rotation[1]).toBe(STARTING_ANGLE)
	})

	it("shows no leaf until long after the lid is open (AC2.3)", () => {
		for (const time of between(0, 4.6)) {
			expect(emptyChestStoryAt(time).leaf.isVisible).toBe(false)
		}
	})

	it("brings one leaf out, which falls from side to side (AC2.3)", () => {
		const { leaf } = emptyChestStoryAt(4.65)
		expect(leaf.isVisible).toBe(true)
		const top = emptyChestStoryAt(5.6).leaf.y
		expect(top).toBeGreaterThan(leaf.y + 0.5)

		const steps = between(5.7, 11.5).map(
			(time) =>
				emptyChestStoryAt(time + 0.05).leaf.x - emptyChestStoryAt(time).leaf.x,
		)
		expect(Math.min(...steps)).toBeLessThan(0)
		expect(Math.max(...steps)).toBeGreaterThan(0)
		// Slowly: still in the air after 5 seconds.
		expect(emptyChestStoryAt(10).leaf.y).toBeGreaterThan(-0.7)
	})

	it("never makes the leaf jump", () => {
		for (const time of between(4.65, 12)) {
			const before = emptyChestStoryAt(time).leaf
			const after = emptyChestStoryAt(time + 0.05).leaf
			expect(Math.abs(after.x - before.x)).toBeLessThan(0.15)
			expect(Math.abs(after.y - before.y)).toBeLessThan(0.15)
		}
	})

	it("leaves the leaf on the water, where it stays (AC2.3)", () => {
		const { leaf } = emptyChestStoryAt(11.6)
		expect(leaf.isVisible).toBe(true)
		// On the front wave, lower than the chest.
		expect(leaf.y).toBeLessThan(-0.85)
		expect(leaf.y).toBeGreaterThan(-0.95)

		expect(emptyChestStoryAt(60).leaf).toEqual(leaf)
	})
})
