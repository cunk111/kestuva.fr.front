import { describe, expect, it } from "vitest"
import {
	BUBBLE_COUNT,
	firstBirths,
	rebirth,
	rollSleepBubble,
	SLEEP_BUBBLE_ARC_DEGREES,
	styleOf,
} from "./sleep-bubble"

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
	it("keeps every direction on one shared arc of 75°, centred 80° above the horizontal", () => {
		const lowest = rollSleepBubble(constant(0)).directionDegrees
		const highest = rollSleepBubble(constant(1)).directionDegrees

		expect(SLEEP_BUBBLE_ARC_DEGREES).toBe(75)
		expect(highest - lowest).toBeCloseTo(SLEEP_BUBBLE_ARC_DEGREES)
		expect((lowest + highest) / 2).toBeCloseTo(-80)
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

		expect(small.startScale).toBeCloseTo(0.55)
		expect(big.startScale).toBeCloseTo(1.35)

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

	it("keeps every letter upright, whatever its direction", () => {
		for (const bubble of rolls) {
			expect(bubble).not.toHaveProperty("rotationDegrees")
		}
	})

	it("moves bigger letters more slowly", () => {
		const bySize = [...rolls].sort((a, b) => a.startScale - b.startScale)
		const speeds = bySize.map(
			(bubble) => bubble.distanceRem / bubble.lifeSeconds,
		)

		for (let index = 1; index < speeds.length; index += 1) {
			expect(speeds[index]).toBeLessThanOrEqual(speeds[index - 1] ?? Number.NaN)
		}
		expect(speeds.at(0)).toBeGreaterThan(
			speeds.at(-1) ?? Number.POSITIVE_INFINITY,
		)
	})

	it("moves each letter away from the centre without leaving the spinner", () => {
		for (const bubble of rolls) {
			expect(bubble.distanceRem).toBeGreaterThan(0)
			// The ring's radius is 5rem (160px).
			expect(bubble.distanceRem).toBeLessThanOrEqual(5)
		}
	})
})

describe("firstBirths", () => {
	it("creates four letters with consecutive ids, born 0.75 s apart", () => {
		const living = firstBirths(constant(0.5), 10)

		expect(living).toHaveLength(BUBBLE_COUNT)
		expect(living.map((entry) => entry.id)).toEqual([10, 11, 12, 13])
		expect(living.map((entry) => entry.delaySeconds)).toEqual([
			0, 0.75, 1.5, 2.25,
		])
	})
})

describe("rebirth", () => {
	it("replaces only the dead letter, with a new id, born at once", () => {
		const living = firstBirths(constant(0.5), 0)
		const next = rebirth(living, 2, 99, constant(1))

		expect(next.map((entry) => entry.id)).toEqual([0, 1, 99, 3])
		expect(next[2]).toEqual({
			id: 99,
			bubble: rollSleepBubble(constant(1)),
			delaySeconds: 0,
		})
		expect(next.filter((entry) => entry.id !== 99)).toEqual(
			living.filter((entry) => entry.id !== 2),
		)
	})
})

describe("styleOf", () => {
	it("turns a letter into CSS custom properties and timings", () => {
		const style = styleOf({
			id: 0,
			bubble: {
				directionDegrees: -90,
				distanceRem: 4,
				startScale: 0.5,
				endScale: 1,
				lifeSeconds: 2,
			},
			delaySeconds: 0.75,
		})

		expect(style).not.toHaveProperty("--sleep-bubble-rotation")
		expect(Number.parseFloat(String(style["--sleep-bubble-dx"]))).toBeCloseTo(0)
		expect(style["--sleep-bubble-dy"]).toBe("-4rem")
		expect(style["--sleep-bubble-start-scale"]).toBe(0.5)
		expect(style["--sleep-bubble-end-scale"]).toBe(1)
		expect(style.animationDuration).toBe("2s")
		expect(style.animationDelay).toBe("0.75s")
	})
})
