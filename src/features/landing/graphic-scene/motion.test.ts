import { describe, expect, it } from "vitest"
import {
	CAMPFIRE,
	HERMIT_CRABS,
	HUT,
	LAKE,
	outlineRadius,
	PALM_TREES,
	ROCKS,
	TREASURE_CHEST,
	VOLCANO,
} from "./island-layout"
import { advanceTime, flickerAt, hermitCrabAt, sleepBubbleAt } from "./motion"

const FRAME = 1 / 60
const FIVE_MINUTES = Array.from({ length: 5 * 60 * 10 }, (_, tenth) => {
	return tenth / 10
})

describe("scene time", () => {
	it("advances with the time between two pictures", () => {
		expect(advanceTime(12, FRAME)).toBeCloseTo(12 + FRAME)
	})

	it("does not jump after a long gap, such as a hidden tab", () => {
		expect(advanceTime(12, 3_600)).toBeGreaterThan(12)
		expect(advanceTime(12, 3_600)).toBeLessThan(12.2)
	})
})

describe("hermit crabs", () => {
	it("start from their place in the layout", () => {
		for (const crab of HERMIT_CRABS) {
			const start = hermitCrabAt(crab, 0)
			expect(start.x).toBeCloseTo(crab.x)
			expect(start.z).toBeCloseTo(crab.z)
		}
	})

	it("move about, each at its own pace (AC1.6)", () => {
		const distances = HERMIT_CRABS.map((crab) =>
			Math.max(
				...FIVE_MINUTES.map((time) => {
					const { x, z } = hermitCrabAt(crab, time)
					return Math.hypot(x - crab.x, z - crab.z)
				}),
			),
		)
		expect(Math.min(...distances)).toBeGreaterThan(0.3)

		const [first, second] = HERMIT_CRABS.map((crab) => {
			const { x, z } = hermitCrabAt(crab, 5)
			return Math.hypot(x - crab.x, z - crab.z)
		})
		expect(first).not.toBeCloseTo(second ?? 0)
	})

	it("walk slowly, without jumping", () => {
		for (const crab of HERMIT_CRABS) {
			for (const time of FIVE_MINUTES) {
				const from = hermitCrabAt(crab, time)
				const to = hermitCrabAt(crab, time + FRAME)
				const speed = Math.hypot(to.x - from.x, to.z - from.z) / FRAME
				expect(speed).toBeLessThan(0.5)
			}
		}
	})

	it("walk forwards", () => {
		for (const crab of HERMIT_CRABS) {
			for (const time of FIVE_MINUTES) {
				const from = hermitCrabAt(crab, time)
				const to = hermitCrabAt(crab, time + FRAME)
				const forwards =
					(to.x - from.x) * Math.sin(from.rotation) +
					(to.z - from.z) * Math.cos(from.rotation)
				expect(forwards).toBeGreaterThan(0)
			}
		}
	})

	it("stay on the beach and bump into nothing", () => {
		const CRAB_SIZE = 0.2
		const obstacles = [
			{ ...HUT, size: 1.3 },
			{ ...TREASURE_CHEST, size: 0.5 },
			{ ...CAMPFIRE, size: 0.5 },
			{ ...VOLCANO, size: VOLCANO.radius },
			{ ...LAKE, size: LAKE.radius },
			...PALM_TREES.map((tree) => ({ ...tree, size: 0.25 })),
			...ROCKS,
		]
		for (const time of FIVE_MINUTES) {
			const crabs = HERMIT_CRABS.map((crab) => hermitCrabAt(crab, time))
			for (const [index, { x, z }] of crabs.entries()) {
				const edge = outlineRadius(Math.atan2(z, x))
				expect(Math.hypot(x, z)).toBeLessThan(edge * 0.88)
				const others = crabs
					.slice(index + 1)
					.map((other) => ({ ...other, size: CRAB_SIZE }))
				for (const other of [...obstacles, ...others]) {
					expect(Math.hypot(x - other.x, z - other.z)).toBeGreaterThan(
						other.size + CRAB_SIZE,
					)
				}
			}
		}
	})
})

describe("campfire", () => {
	const levels = FIVE_MINUTES.map(flickerAt)

	it("flickers", () => {
		expect(Math.max(...levels) - Math.min(...levels)).toBeGreaterThan(0.03)
	})

	it("never flashes: its light changes by less than 10% (WCAG 2.3.1)", () => {
		expect(Math.min(...levels)).toBeGreaterThan(0.95)
		expect(Math.max(...levels)).toBeLessThan(1.05)
	})
})

describe('"zzzz"', () => {
	const life = Array.from({ length: 101 }, (_, percent) => {
		return sleepBubbleAt(percent / 100)
	})

	it("rise and grow all along their life", () => {
		for (const [index, now] of life.entries()) {
			const next = life[index + 1]
			if (next !== undefined) {
				expect(next.up).toBeGreaterThan(now.up)
				expect(next.size).toBeGreaterThan(now.size)
			}
		}
	})

	it("appear and vanish little by little", () => {
		expect(life.at(0)?.opacity).toBe(0)
		expect(life.at(50)?.opacity).toBe(1)
		expect(life.at(-1)?.opacity).toBe(0)
	})
})
