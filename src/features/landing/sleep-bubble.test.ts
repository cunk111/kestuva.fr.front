import { describe, expect, it } from "vitest"
import { rollSleepBubble, SLEEP_BUBBLE_ARC_DEGREES } from "./sleep-bubble"

function constant(value: number) {
	return () => value
}

// A deterministic stand-in for Math.random, so the tests never depend on luck.
function sequence(seed: number) {
	let state = seed
	return () => {
		state = (state * 16_807) % 2_147_483_647
		return (state - 1) / 2_147_483_646
	}
}

const rolls = Array.from({ length: 200 }, (_, index) =>
	rollSleepBubble(sequence(index + 1)),
)

describe("rollSleepBubble", () => {
	it("keeps every direction on one shared arc of 25°", () => {
		const lowest = rollSleepBubble(constant(0)).directionDegrees
		const highest = rollSleepBubble(constant(1)).directionDegrees

		expect(highest - lowest).toBeCloseTo(SLEEP_BUBBLE_ARC_DEGREES)
		for (const bubble of rolls) {
			expect(bubble.directionDegrees).toBeGreaterThanOrEqual(lowest)
			expect(bubble.directionDegrees).toBeLessThanOrEqual(highest)
		}
	})

	it("points the arc upwards, so the letters rise", () => {
		for (const bubble of rolls) {
			const radians = (bubble.directionDegrees * Math.PI) / 180
			// Screen coordinates: a negative y goes up.
			expect(Math.sin(radians)).toBeLessThan(0)
		}
	})

	it("gives each letter a life proportional to its size at birth", () => {
		const ratios = rolls.map((bubble) => bubble.lifeSeconds / bubble.startScale)
		const [first = Number.NaN] = ratios

		expect(first).toBeGreaterThan(0)
		for (const ratio of ratios) {
			expect(ratio).toBeCloseTo(first)
		}
	})

	it("varies the size at birth, so lives differ", () => {
		const small = rollSleepBubble(constant(0))
		const big = rollSleepBubble(constant(1))

		expect(big.startScale).toBeGreaterThan(small.startScale)
		expect(big.lifeSeconds).toBeGreaterThan(small.lifeSeconds)
	})

	it("makes every letter grow, at a speed that varies", () => {
		const speeds = rolls.map(
			(bubble) => (bubble.endScale - bubble.startScale) / bubble.lifeSeconds,
		)

		expect(Math.min(...speeds)).toBeGreaterThan(0)
		expect(Math.max(...speeds) - Math.min(...speeds)).toBeGreaterThan(0.05)
	})

	it("tilts each letter differently, within ±25°", () => {
		const rotations = rolls.map((bubble) => bubble.rotationDegrees)

		expect(Math.min(...rotations)).toBeGreaterThanOrEqual(-25)
		expect(Math.max(...rotations)).toBeLessThanOrEqual(25)
		expect(new Set(rotations).size).toBeGreaterThan(100)
	})

	it("moves each letter away from the centre without leaving the spinner", () => {
		for (const bubble of rolls) {
			expect(bubble.distanceRem).toBeGreaterThan(0)
			// The ring's radius is 5rem (160px).
			expect(bubble.distanceRem).toBeLessThanOrEqual(5)
		}
	})
})
