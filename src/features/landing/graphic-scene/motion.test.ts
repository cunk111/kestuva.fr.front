import { describe, expect, it } from "vitest"
import { STARTING_VIEW } from "../view-angle"
import { cameraAim } from "./camera-aim"
import { frameIsland, VERTICAL_FIELD_OF_VIEW_DEGREES } from "./camera-framing"
import {
	CAMPFIRE,
	HERMIT_CRABS,
	HUT,
	ISLAND_RADIUS,
	LAKE,
	outlineRadius,
	PALM_TREES,
	ROCKS,
	TREASURE_CHEST,
	VOLCANO,
} from "./island-layout"
import {
	advanceClock,
	advanceTime,
	FOAM_FACETS,
	flickerAt,
	foamAt,
	hermitCrabAt,
	LAVA_BUBBLES,
	lavaBubbleAt,
	START_OF_CLOCK,
	seaplaneAt,
	sleepBubbleAt,
	smokePuffAt,
} from "./motion"
import { CRATER_RADIUS, LAVA_HEIGHT } from "./volcano-shape"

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

describe("time of a Theme (spec 004, AC1.5)", () => {
	const day = {
		elapsed: FRAME,
		isPaused: false,
		theme: "Day",
		viewAngle: 1,
	} as const
	const sinceShown = ({ time, themeStart }: typeof START_OF_CLOCK) =>
		time - themeStart

	it("starts at 0 with the first picture, then follows the scene time", () => {
		const first = advanceClock(START_OF_CLOCK, day)
		const second = advanceClock(first, day)

		expect(sinceShown(first)).toBe(0)
		expect(sinceShown(second)).toBeCloseTo(FRAME)
	})

	it("starts again when another Theme is shown, while the scene time goes on", () => {
		const before = advanceClock(advanceClock(START_OF_CLOCK, day), day)
		const after = advanceClock(before, { ...day, theme: "Night" })

		expect(sinceShown(after)).toBe(0)
		expect(after.time).toBeGreaterThan(before.time)
	})

	it("stops while the scene is paused (AC6.1)", () => {
		const before = advanceClock(advanceClock(START_OF_CLOCK, day), day)
		const after = advanceClock(before, { ...day, isPaused: true })

		expect(sinceShown(after)).toBe(sinceShown(before))
		expect(after.time).toBe(before.time)
	})

	it("keeps the angle that the view had when the Theme was shown", () => {
		const first = advanceClock(START_OF_CLOCK, day)
		const turned = advanceClock(first, { ...day, viewAngle: 2 })
		const night = advanceClock(turned, {
			...day,
			theme: "Night",
			viewAngle: 3,
		})

		expect(turned.viewAngle).toBe(1)
		expect(night.viewAngle).toBe(3)
	})
})

// Where a point is seen on the screen, before the view has turned or tilted: from -1 to 1, from left
// to right and from bottom to top.
function onScreen(
	{ x, y, z }: { x: number; y: number; z: number },
	viewAngle: number,
	aspect: number,
) {
	const { height } = STARTING_VIEW
	const { distance } = frameIsland({
		islandRadius: ISLAND_RADIUS,
		topHeight: VOLCANO.topHeight,
		aspect,
	})
	const { sin, cos } = Math
	const right = x * cos(viewAngle) - z * sin(viewAngle)
	const ahead = cos(height) * distance - x * sin(viewAngle) - z * cos(viewAngle)
	const above = y - sin(height) * distance
	const aim = cameraAim(height)
	const depth = ahead * cos(aim) - above * sin(aim)
	const halfHeight =
		depth * Math.tan((VERTICAL_FIELD_OF_VIEW_DEGREES * Math.PI) / 360)
	return {
		x: right / (halfHeight * aspect),
		y: (ahead * sin(aim) + above * cos(aim)) / halfHeight,
	}
}

describe("seaplane by Day (spec 004, AC1.1)", () => {
	const TURN_SECONDS = 40
	// The view opens at another angle at each time of the day.
	const VIEW_ANGLES = [0, 0.7, 2, 4.5]
	const ONE_TURN = Array.from(
		{ length: TURN_SECONDS * 10 + 1 },
		(_, tenth) => tenth / 10,
	)
	const dayAt = (time: number, viewAngle = 0) => {
		const seaplane = seaplaneAt("Day", time, viewAngle)
		if (seaplane === undefined) {
			throw new Error("There is no seaplane by Day.")
		}
		return seaplane
	}

	it("flies on a circle a little wider than the island, about as high as the top of the volcano", () => {
		const farthestShore = Math.max(
			...Array.from({ length: 360 }, (_, degree) =>
				outlineRadius((degree * Math.PI) / 180),
			),
		)
		for (const time of ONE_TURN) {
			const { x, y, z } = dayAt(time)
			expect(Math.hypot(x, z)).toBeGreaterThan(farthestShore + 1.5)
			expect(Math.hypot(x, z)).toBeLessThan(farthestShore + 5)
			expect(Math.abs(y - VOLCANO.topHeight)).toBeLessThan(1)
		}
	})

	it("makes a full turn in about 40 seconds, at a steady speed", () => {
		const start = dayAt(0)
		const half = dayAt(TURN_SECONDS / 2)
		const end = dayAt(TURN_SECONDS)

		expect(end.x).toBeCloseTo(start.x)
		expect(end.z).toBeCloseTo(start.z)
		expect(half.x).toBeCloseTo(-start.x)
		expect(half.z).toBeCloseTo(-start.z)

		const steps = ONE_TURN.slice(1).map((time, index) => {
			const before = dayAt(ONE_TURN[index] ?? 0)
			const after = dayAt(time)
			return Math.hypot(after.x - before.x, after.z - before.z)
		})
		expect(Math.max(...steps) - Math.min(...steps)).toBeLessThan(0.001)
		expect(Math.min(...steps)).toBeGreaterThan(0.1)
		// No jump between two pictures.
		expect(Math.max(...steps)).toBeLessThan(0.3)
	})

	it("flies nose first, and leans towards the inside of its turn", () => {
		for (const time of ONE_TURN) {
			const now = dayAt(time)
			const next = dayAt(time + 0.01)
			const step = Math.hypot(next.x - now.x, next.z - now.z)
			expect((next.x - now.x) / step).toBeCloseTo(Math.sin(now.heading), 1)
			expect((next.z - now.z) / step).toBeCloseTo(Math.cos(now.heading), 1)

			// The side it leans to: its left for a positive bank.
			const side = Math.sign(now.bank)
			const towardsCentre =
				-now.x * Math.cos(now.heading) + now.z * Math.sin(now.heading)
			expect(side * towardsCentre).toBeGreaterThan(0)
			expect(Math.abs(now.bank)).toBeLessThan(0.5)
		}
	})

	it("rises and sinks gently, never the same way at each turn", () => {
		const heights = ONE_TURN.map((time) => dayAt(time).y)
		expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.8)

		// Every top of its flight in three turns. A plain wave would give them all the same height.
		const tenths = Array.from({ length: 3 * TURN_SECONDS * 10 }, (_, tenth) => {
			return tenth / 10
		})
		const tops = tenths
			.filter(
				(time) =>
					dayAt(time).y > dayAt(time - 0.1).y &&
					dayAt(time).y >= dayAt(time + 0.1).y,
			)
			.map((time) => dayAt(time).y)
		expect(tops.length).toBeGreaterThan(9)
		expect(Math.max(...tops) - Math.min(...tops)).toBeGreaterThan(0.2)

		for (const time of ONE_TURN) {
			// One second is enough to see it move, and too short for a lurch.
			expect(Math.abs(dayAt(time + 1).y - dayAt(time).y)).toBeLessThan(0.7)
		}
	})

	it("lifts its nose as it rises, lowers it as it sinks, and rocks from side to side", () => {
		for (const time of ONE_TURN) {
			const now = dayAt(time)
			const next = dayAt(time + 0.01)
			const forwards = Math.hypot(next.x - now.x, next.z - now.z)
			expect(now.pitch).toBeCloseTo(Math.atan2(next.y - now.y, forwards), 1)
			expect(Math.abs(now.pitch)).toBeLessThan(0.4)
		}
		const banks = ONE_TURN.map((time) => dayAt(time).bank)
		expect(Math.max(...banks) - Math.min(...banks)).toBeGreaterThan(0.12)
	})

	it("is in the starting view at time 0, above the top of the volcano, on a wide screen and on a phone", () => {
		for (const viewAngle of VIEW_ANGLES) {
			for (const aspect of [16 / 9, 4 / 3, 1080 / 2340]) {
				const seaplane = dayAt(0, viewAngle)
				const seen = onScreen(seaplane, viewAngle, aspect)
				// Its wings need some room on each side.
				expect(Math.abs(seen.x)).toBeLessThan(0.75)
				expect(Math.abs(seen.y)).toBeLessThan(0.75)
				const { x, z, topHeight: y } = VOLCANO
				expect(seen.y).toBeGreaterThan(
					onScreen({ x, y, z }, viewAngle, aspect).y + 0.03,
				)
			}
		}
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

describe("lava bubbles", () => {
	const bubbles = Array.from({ length: LAVA_BUBBLES }, (_, index) =>
		FIVE_MINUTES.map((time) => lavaBubbleAt(index, time)),
	)

	it("swell and burst, again and again, each at its own time (AC1.3)", () => {
		for (const bubble of bubbles) {
			expect(Math.max(...bubble.map(({ swell }) => swell))).toBeGreaterThan(
				0.95,
			)
			expect(Math.max(...bubble.map(({ burst }) => burst))).toBeGreaterThan(0.9)
			expect(Math.min(...bubble.map(({ swell }) => swell))).toBeLessThan(0.05)
		}
		const swelling = FIVE_MINUTES.map(
			(_, index) =>
				bubbles.filter((bubble) => (bubble[index]?.swell ?? 0) > 0.1).length,
		)
		expect(Math.min(...swelling)).toBeGreaterThanOrEqual(1)
	})

	it("stay inside the crater", () => {
		for (const { x, z, size } of bubbles.flat()) {
			expect(Math.hypot(x, z) + size).toBeLessThan(1)
		}
	})

	it("come back at another place", () => {
		for (const bubble of bubbles) {
			const places = new Set(bubble.map(({ x }) => x.toFixed(3)))
			expect(places.size).toBeGreaterThan(10)
		}
	})

	it("swell slowly, and burst at most once every four seconds, never as a flash (WCAG 2.3.1)", () => {
		for (const bubble of bubbles) {
			const bursts = bubble.filter(
				({ burst }, index) => burst > 0 && bubble[index - 1]?.burst === 0,
			)
			expect(bursts.length).toBeGreaterThan(0)
			expect(bursts.length).toBeLessThanOrEqual((5 * 60) / 4)
		}
	})
})

describe("foam of the waterfall", () => {
	const facets = Array.from({ length: FOAM_FACETS }, (_, index) =>
		FIVE_MINUTES.map((time) => foamAt(index, time)),
	)

	it("brightens and fades, each facet at its own pace (AC2.2)", () => {
		for (const facet of facets) {
			expect(Math.max(...facet)).toBeGreaterThan(0.95)
			expect(Math.min(...facet)).toBeLessThan(0.05)
		}
		const now = new Set(facets.map((facet) => facet[100]?.toFixed(3)))
		expect(now.size).toBeGreaterThan(FOAM_FACETS / 2)
	})

	it("never goes out all at once, nor lights up all at once", () => {
		const mean = FIVE_MINUTES.map(
			(_, index) =>
				facets.reduce((sum, facet) => sum + (facet[index] ?? 0), 0) /
				FOAM_FACETS,
		)
		expect(Math.min(...mean)).toBeGreaterThan(0.15)
		expect(Math.max(...mean)).toBeLessThan(0.75)
	})

	it("sparkles softly: a facet lights up at most once every two seconds (WCAG 2.3.1)", () => {
		for (const facet of facets) {
			const times = facet.filter(
				(bright, index) => bright > 0.5 && (facet[index - 1] ?? 1) <= 0.5,
			)
			expect(times.length).toBeGreaterThan(0)
			expect(times.length).toBeLessThanOrEqual((5 * 60) / 2)
		}
	})
})

describe("smoke of the volcano", () => {
	const life = Array.from({ length: 101 }, (_, percent) =>
		smokePuffAt(percent / 100),
	)

	it("rises, drifts and grows all along its life (AC1.5)", () => {
		for (const [index, now] of life.slice(1).entries()) {
			const before = life[index]
			expect(now.up).toBeGreaterThan(before?.up ?? 0)
			expect(now.drift).toBeGreaterThan(before?.drift ?? 0)
			expect(now.size).toBeGreaterThan(before?.size ?? 0)
		}
	})

	it("appears and vanishes little by little, and is never thick", () => {
		expect(life.at(0)?.opacity).toBe(0)
		expect(life.at(-1)?.opacity).toBe(0)
		const thickest = Math.max(...life.map(({ opacity }) => opacity))
		expect(thickest).toBeGreaterThan(0.3)
		expect(thickest).toBeLessThan(0.75)
		for (const [index, { opacity }] of life.slice(1).entries()) {
			expect(Math.abs(opacity - (life[index]?.opacity ?? 0))).toBeLessThan(0.07)
		}
	})

	it("starts inside the crater", () => {
		expect(life.at(0)?.size).toBeGreaterThan(0)
		expect(life.at(0)?.size).toBeLessThan(CRATER_RADIUS)
		expect(life.at(0)?.up).toBeLessThan(VOLCANO.topHeight - LAVA_HEIGHT)
	})

	it("vanishes before it reaches the sky in the starting view, on every screen (AC1.5)", () => {
		const highest =
			LAVA_HEIGHT + Math.max(...life.map(({ up, size }) => up + size))
		expect(highest).toBeGreaterThan(VOLCANO.topHeight + 1.5)
		// The sky begins at the height of the camera.
		for (const aspect of [0.4, 0.75, 1, 1.78, 3]) {
			const { distance } = frameIsland({
				islandRadius: ISLAND_RADIUS,
				topHeight: VOLCANO.topHeight,
				aspect,
			})
			expect(highest).toBeLessThan(distance * Math.sin(STARTING_VIEW.height))
		}
	})
})
