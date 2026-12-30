import { describe, expect, it } from "vitest"
import { resolveSky } from "@/features/theme/resolve-sky"
import { STEP_SECONDS } from "../../../../e2e/step-time"
import { FALLBACK_CAPTURES } from "../../../../scripts/fallback-captures"
import {
	flightCircle,
	TALL_SCREEN_SETTINGS,
	WIDE_SCREEN_SETTINGS,
} from "../quote/quote-settings"
import { startingAngle } from "../starting-view"
import { STARTING_VIEW } from "../view-angle"
import { cameraAim } from "./camera-aim"
import { frameIsland, VERTICAL_FIELD_OF_VIEW_DEGREES } from "./camera-framing"
import { cavePoint, DARK_WALL, FRONT, OPENING } from "./cave-shape"
import { DECK_HEIGHT, dockPosts } from "./dock-shape"
import {
	CAMPFIRE,
	DOCK,
	groundHeight,
	HERMIT_CRABS,
	HUT,
	ISLAND_RADIUS,
	LAKE,
	LAKE_LEVEL,
	MOORING,
	outlineRadius,
	PALM_TREES,
	ROCKS,
	TREASURE_CHEST,
	VOLCANO,
	WATERFALL,
} from "./island-layout"
import {
	advanceClock,
	advanceTime,
	FISH,
	FOAM_FACETS,
	fishJumpAt,
	flickerAt,
	foamAt,
	HEARTS,
	heartAt,
	hermitCrabAt,
	LAVA_BUBBLES,
	lavaBubbleAt,
	MOORED,
	parrotAt,
	type SeaplanePlace,
	START_OF_CLOCK,
	seaplaneAt,
	sleepBubbleAt,
	smokePuffAt,
} from "./motion"
import { quotePlace } from "./quote-place"
import {
	CRATER_RADIUS,
	GROOVE_ANGLE,
	LAVA_HEIGHT,
	slopeDistance,
} from "./volcano-shape"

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
	const dayAt = (time: number, viewAngle = 0) =>
		seaplaneAt("Day", time, viewAngle)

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

describe("circle of the seaplane by Day (spec 005)", () => {
	const WIDE_SCREEN_CIRCLE = flightCircle(WIDE_SCREEN_SETTINGS)
	const TALL_SCREEN_CIRCLE = flightCircle(TALL_SCREEN_SETTINGS)
	const VIEW_ANGLES = Array.from(
		{ length: 24 },
		(_, index) => (index * Math.PI) / 12,
	)
	const TWO_TURNS = Array.from({ length: 801 }, (_, tenth) => tenth / 10)
	// The view turns slowly while nobody touches it.
	const SLOW_TURN = (2 * Math.PI) / 120
	const WIDE_SCREENS = [4 / 3, 16 / 9, 844 / 390]

	it("passes behind the words of a wide screen soon after the start, in any starting view, whether the view turns or not (AC2.1)", () => {
		for (const viewAngle of VIEW_ANGLES) {
			const {
				position: [x, y, z],
				width,
			} = quotePlace(viewAngle, WIDE_SCREEN_SETTINGS, 16 / 9)
			const awayFromViewer = (place: { x: number; z: number }) =>
				-place.x * Math.sin(viewAngle) - place.z * Math.cos(viewAngle)
			for (const aspect of WIDE_SCREENS) {
				for (const slowTurn of [0, SLOW_TURN]) {
					const behind = TWO_TURNS.filter((time) => {
						const seaplane = seaplaneAt(
							"Day",
							time,
							viewAngle,
							WIDE_SCREEN_CIRCLE,
						)
						const viewNow = viewAngle + slowTurn * time
						const seen = onScreen(seaplane, viewNow, aspect)
						const words = onScreen({ x, y, z }, viewNow, aspect)
						const edge = onScreen(
							{
								x: x + (Math.cos(viewAngle) * width) / 2,
								y: y + width / 4,
								z: z - (Math.sin(viewAngle) * width) / 2,
							},
							viewNow,
							aspect,
						)
						return (
							awayFromViewer(seaplane) > awayFromViewer({ x, z }) + 2 &&
							Math.abs(seen.x - words.x) < edge.x - words.x &&
							Math.abs(seen.y - words.y) < edge.y - words.y
						)
					})
					expect(behind[0] ?? Number.POSITIVE_INFINITY).toBeLessThan(5)
					// Long enough to be noticed.
					expect(behind.filter((time) => time < 10).length).toBeGreaterThan(20)
				}
			}
		}
	})

	it.each([
		{ screen: "wide", circle: WIDE_SCREEN_CIRCLE, radius: 22, height: 8 },
		{ screen: "tall", circle: TALL_SCREEN_CIRCLE, radius: 12, height: 7 },
	])(
		"keeps its distance and its height on a $screen screen, clear of the volcano (AC2.1, AC3.2)",
		({ circle, radius, height }) => {
			for (const time of TWO_TURNS) {
				const { x, y, z } = seaplaneAt("Day", time, 0, circle)
				expect(Math.hypot(x, z)).toBeCloseTo(radius)
				expect(Math.abs(y - height)).toBeLessThan(1)
				// Half of its wings is 2.4.
				expect(Math.hypot(x - VOLCANO.x, z - VOLCANO.z)).toBeGreaterThan(
					VOLCANO.radius + 2.4,
				)
			}
		},
	)

	it("stays clear of the parrot and of the words on a wide screen", () => {
		const {
			position: [x, , z],
			width,
		} = quotePlace(0, WIDE_SCREEN_SETTINGS, 16 / 9)
		for (const time of TWO_TURNS) {
			const seaplane = seaplaneAt("Day", time, 0, WIDE_SCREEN_CIRCLE)
			const parrot = parrotAt("Day", time, 0)
			if (parrot === undefined) {
				throw new Error("The parrot flies all Day.")
			}
			expect(
				Math.hypot(seaplane.x - parrot.x, seaplane.z - parrot.z),
			).toBeGreaterThan(10)
			// Farther than either end of the words: the browser draws what is see-through from the farthest
			// to the nearest, and must never hesitate between the words and the propeller.
			expect(Math.hypot(seaplane.x - x, seaplane.z - z)).toBeGreaterThan(
				width / 2 + 2,
			)
		}
	})

	it("points its nose where it goes on the wide circle too", () => {
		for (const time of TWO_TURNS) {
			const now = seaplaneAt("Day", time, 0, WIDE_SCREEN_CIRCLE)
			const next = seaplaneAt("Day", time + 0.01, 0, WIDE_SCREEN_CIRCLE)
			const forwards = Math.hypot(next.x - now.x, next.z - now.z)
			expect(now.pitch).toBeCloseTo(Math.atan2(next.y - now.y, forwards), 1)
		}
	})

	it("changes nothing at Dusk and at Night", () => {
		for (const theme of ["Dusk", "Night"] as const) {
			for (const time of [0, 5, 15, 30]) {
				expect(seaplaneAt(theme, time, 1, WIDE_SCREEN_CIRCLE)).toEqual(
					seaplaneAt(theme, time, 1, TALL_SCREEN_CIRCLE),
				)
			}
		}
	})
})

describe("seaplane at Dusk (spec 004, AC1.2, AC1.3)", () => {
	// The Dusk can start with the view at any angle.
	const VIEW_ANGLES = Array.from(
		{ length: 72 },
		(_, index) => (index * Math.PI) / 36,
	)
	const FIRST_MINUTE = Array.from({ length: 601 }, (_, tenth) => tenth / 10)
	const SLOW_TURN = (2 * Math.PI) / 120
	const towardsTheViewer = ({ x, z }: SeaplanePlace, viewAngle: number) =>
		x * Math.sin(viewAngle) + z * Math.cos(viewAngle)
	const touchdown = (viewAngle: number) =>
		FIRST_MINUTE.find((time) => seaplaneAt("Dusk", time, viewAngle).y <= 0) ??
		Number.POSITIVE_INFINITY

	it("comes in low over the sea, from the back of the view", () => {
		for (const viewAngle of VIEW_ANGLES) {
			const start = seaplaneAt("Dusk", 0, viewAngle)
			expect(start.y).toBeGreaterThan(2)
			expect(start.y).toBeLessThan(VOLCANO.topHeight)
			expect(towardsTheViewer(start, viewAngle)).toBeLessThan(-25)
			expect(start.isEngineRunning).toBe(true)
		}
	})

	it("touches down beyond the island within about 8 seconds, in view although the view turns, on a wide screen and on a phone", () => {
		for (const viewAngle of VIEW_ANGLES) {
			const time = touchdown(viewAngle)
			expect(time).toBeGreaterThan(4)
			expect(time).toBeLessThan(8.5)

			const seaplane = seaplaneAt("Dusk", time, viewAngle)
			const viewNow = viewAngle + time * SLOW_TURN
			expect(towardsTheViewer(seaplane, viewNow)).toBeLessThan(-18)
			for (const aspect of [16 / 9, 4 / 3, 1080 / 2340]) {
				const seen = onScreen(seaplane, viewNow, aspect)
				expect(Math.abs(seen.x)).toBeLessThan(1)
				expect(Math.abs(seen.y)).toBeLessThan(0.9)
			}
		}
	})

	it("is not hidden by the volcano as it touches down, in the views that the Dusk opens on", () => {
		// The sun sets between about these angles all year round, in Paris and in New York.
		for (let degrees = 0; degrees <= 75; degrees += 5) {
			const viewAngle = (degrees * Math.PI) / 180
			const time = touchdown(viewAngle)
			const viewNow = viewAngle + time * SLOW_TURN
			const seaplane = seaplaneAt("Dusk", time, viewAngle)
			const flank = Array.from({ length: 8 }, (_, step) => {
				const height = (step / 7) * VOLCANO.topHeight
				const radius =
					VOLCANO.radius -
					((VOLCANO.radius - CRATER_RADIUS) * height) / VOLCANO.topHeight
				return onScreen(
					{
						x: VOLCANO.x - Math.cos(viewNow) * radius,
						y: height,
						z: VOLCANO.z + Math.sin(viewNow) * radius,
					},
					viewNow,
					16 / 9,
				)
			})
			// To the left of the flank, at the height at which it is seen.
			const seen = onScreen(seaplane, viewNow, 16 / 9)
			const beside = flank.find(({ y }) => y >= seen.y) ?? flank.at(-1)
			expect(seen.x).toBeLessThan((beside?.x ?? -1) - 0.02)
		}
	})

	it("only sinks until it touches the water, then stays on it", () => {
		for (const viewAngle of VIEW_ANGLES) {
			const landed = touchdown(viewAngle)
			for (const time of FIRST_MINUTE) {
				const now = seaplaneAt("Dusk", time, viewAngle)
				const next = seaplaneAt("Dusk", time + 0.1, viewAngle)
				expect(next.y).toBeLessThanOrEqual(now.y)
				expect(now.afloat).toBeLessThanOrEqual(next.afloat)
				if (time < landed) {
					expect(now.afloat).toBe(0)
				} else {
					expect(now.y).toBe(0)
				}
			}
			expect(seaplaneAt("Dusk", landed + 4, viewAngle).afloat).toBe(1)
		}
	})

	it("never crosses the island", () => {
		for (const viewAngle of VIEW_ANGLES) {
			for (const time of FIRST_MINUTE) {
				const { x, z } = seaplaneAt("Dusk", time, viewAngle)
				const shore = outlineRadius(Math.atan2(z, x))
				expect(Math.hypot(x, z)).toBeGreaterThan(shore + 2.5)
			}
		}
	})

	it("never jumps, nor turns on the spot, and slows down on the water", () => {
		for (const viewAngle of VIEW_ANGLES) {
			const speeds = FIRST_MINUTE.map((time) => {
				const now = seaplaneAt("Dusk", time, viewAngle)
				const next = seaplaneAt("Dusk", time + FRAME, viewAngle)
				expect(Math.abs(next.heading - now.heading) / FRAME).toBeLessThan(1.25)
				expect(Math.abs(next.pitch - now.pitch) / FRAME).toBeLessThan(0.35)
				expect(Math.abs(next.bank - now.bank) / FRAME).toBeLessThan(0.35)
				return Math.hypot(next.x - now.x, next.z - now.z) / FRAME
			})
			expect(Math.max(...speeds)).toBeLessThan(10)
			for (const [index, speed] of speeds.slice(1).entries()) {
				expect(Math.abs(speed - (speeds[index] ?? 0))).toBeLessThan(0.2)
			}
			expect(speeds[190] ?? 9).toBeLessThan((speeds[80] ?? 0) / 2)
		}
	})

	it("moors at the dock about 25 seconds after the start, stops its propeller and stays there", () => {
		for (const viewAngle of VIEW_ANGLES) {
			expect(seaplaneAt("Dusk", 15, viewAngle).isEngineRunning).toBe(true)
			for (const time of [26, 40, 600]) {
				const { x, z, heading, afloat, isEngineRunning } = seaplaneAt(
					"Dusk",
					time,
					viewAngle,
				)
				expect(x).toBeCloseTo(MOORING.x)
				expect(z).toBeCloseTo(MOORING.z)
				expect(Math.cos(heading - MOORING.heading)).toBeCloseTo(1)
				expect(afloat).toBe(1)
				expect(isEngineRunning).toBe(false)
			}
			const { x, z } = seaplaneAt("Dusk", 20, viewAngle)
			expect(Math.hypot(x - MOORING.x, z - MOORING.z)).toBeGreaterThan(1)
		}
	})

	it("touches neither the deck nor the posts of the dock", () => {
		const outline = [
			// The hull, from the nose to the tail.
			...[-0.42, 0.42].flatMap((left) =>
				[1.5, 0.8, 0, -0.3].map((ahead) => ({ ahead, left, height: 0.3 })),
			),
			...[-0.34, 0.34].map((left) => ({ ahead: -0.6, left, height: 0.3 })),
			...[-0.2, 0.2].map((left) => ({ ahead: -1.15, left, height: 0.3 })),
			...[-1, 1].flatMap((side) => [
				// The wing.
				...[0.6, 1.2, 1.7, 2.1, 2.4].map((left) => ({
					ahead: -0.13,
					left: side * left,
					height: 1.06,
				})),
				// The float under it.
				...[
					[-0.45, 0],
					[-0.05, -0.14],
					[-0.05, 0.14],
					[0.72, 0],
				].map(([ahead = 0, aside = 0]) => ({
					ahead,
					left: side * 1.62 + aside,
					height: 0.15,
				})),
				// The tail.
				...[
					[-1.46, 0.3],
					[-1.6, 0.74],
					[-1.76, 0.84],
				].map(([ahead = 0, left = 0]) => ({
					ahead,
					left: side * left,
					height: 0.5,
				})),
			]),
		]
		const { sin, cos } = Math
		const posts = dockPosts()
		const touching: string[] = []
		for (const viewAngle of VIEW_ANGLES) {
			for (const time of FIRST_MINUTE.filter((time) => time > 15)) {
				const { x, z, heading } = seaplaneAt("Dusk", time, viewAngle)
				for (const { ahead, left, height } of outline) {
					const point = {
						x: x + sin(heading) * ahead + cos(heading) * left,
						z: z + cos(heading) * ahead - sin(heading) * left,
					}
					const [right, forth] = [point.x - DOCK.x, point.z - DOCK.z]
					const along = right * sin(DOCK.rotation) + forth * cos(DOCK.rotation)
					const across = right * cos(DOCK.rotation) - forth * sin(DOCK.rotation)
					const isOverTheDeck =
						along < DOCK.length && Math.abs(across) < DOCK.width / 2
					if (isOverTheDeck && height < DECK_HEIGHT + 0.2) {
						touching.push(`deck at ${time} s`)
					}
					for (const post of posts) {
						const away = Math.hypot(point.x - post.x, point.z - post.z)
						if (away < 0.08 && height < post.top + 0.1) {
							touching.push(`post at ${time} s`)
						}
					}
				}
			}
		}
		expect(touching).toEqual([])
	})
})

describe("seaplane at Night (spec 004, AC1.4)", () => {
	it("is moored at the dock from the start, its propeller stopped", () => {
		for (const time of [0, 10, 600]) {
			for (const viewAngle of [0, 2, 4]) {
				const seaplane = seaplaneAt("Night", time, viewAngle)
				expect(seaplane).toMatchObject(MOORING)
				expect(seaplane.y).toBe(0)
				expect(seaplane.afloat).toBe(1)
				expect(seaplane.isEngineRunning).toBe(false)
			}
		}
	})
})

// Everything about the parrot is measured from the axis of the volcano.
const fromVolcano = ({ x, z }: { x: number; z: number }) =>
	Math.hypot(x - VOLCANO.x, z - VOLCANO.z)

// How far it is from the slope, at its own height.
const fromSlope = (place: { x: number; y: number; z: number }) =>
	fromVolcano(place) -
	slopeDistance(Math.atan2(place.z - VOLCANO.z, place.x - VOLCANO.x), place.y)

// Half the length of an open wing or of the parrot, whichever is longer.
const PARROT_REACH = 1
// The leaves of the palm trees arch, then hang: at the height at which the parrot flies, they are
// within this distance of the top of the trunk.
const PALM_LEAVES = 1.3

const palmTops = PALM_TREES.map((tree) => ({
	x: tree.x + Math.cos(tree.leanAngle) * tree.lean,
	y: groundHeight(tree) + tree.height,
	z: tree.z + Math.sin(tree.leanAngle) * tree.lean,
}))

describe("parrot by Day (spec 004, AC3.1)", () => {
	const MINUTE = Array.from({ length: 60 * 10 }, (_, step) => step / 10)
	const dayAt = (time: number, viewAngle = 0) => {
		const place = parrotAt("Day", time, viewAngle)
		expect(place).toBeDefined()
		if (place === undefined) {
			throw new Error(`No parrot by Day at ${time} s.`)
		}
		return place
	}

	it("flies in circles close around the volcano, and never into it", () => {
		const distances = MINUTE.map((time) => fromVolcano(dayAt(time)))
		expect(Math.max(...distances) - Math.min(...distances)).toBeLessThan(0.01)
		expect(Math.max(...distances)).toBeLessThan(VOLCANO.radius)
		for (const time of MINUTE) {
			expect(fromSlope(dayAt(time))).toBeGreaterThan(PARROT_REACH)
		}

		const quarters = new Set(
			MINUTE.map((time) => {
				const { x, z } = dayAt(time)
				return `${x > VOLCANO.x} ${z > VOLCANO.z}`
			}),
		)
		expect(quarters.size).toBe(4)
	})

	it("stays inside the circle of the seaplane, and below it", () => {
		const seaplanes = MINUTE.map((time) => seaplaneAt("Day", time, 0))
		const lowest = Math.min(...seaplanes.map(({ y }) => y))
		const nearest = Math.min(...seaplanes.map(({ x, z }) => Math.hypot(x, z)))
		for (const time of MINUTE) {
			const { x, y, z } = dayAt(time)
			expect(y).toBeLessThan(lowest)
			expect(Math.hypot(x, z) + PARROT_REACH).toBeLessThan(nearest - 2)
		}
	})

	it("flies clear of the palm trees", () => {
		for (const time of MINUTE) {
			const { x, y, z } = dayAt(time)
			for (const top of palmTops) {
				expect(Math.hypot(x - top.x, y - top.y, z - top.z)).toBeGreaterThan(
					PALM_LEAVES + PARROT_REACH / 2,
				)
			}
		}
	})

	it("flies beak first without jumping, leans into its turn and beats its wings", () => {
		for (const time of MINUTE) {
			const now = dayAt(time)
			const next = dayAt(time + 0.01)
			const step = Math.hypot(next.x - now.x, next.y - now.y, next.z - now.z)
			expect(step).toBeGreaterThan(0.01)
			expect(step).toBeLessThan(0.03)
			const flat = Math.cos(now.pitch)
			expect((next.x - now.x) / step).toBeCloseTo(
				Math.sin(now.heading) * flat,
				1,
			)
			expect((next.y - now.y) / step).toBeCloseTo(Math.sin(now.pitch), 1)
			expect((next.z - now.z) / step).toBeCloseTo(
				Math.cos(now.heading) * flat,
				1,
			)

			const towardsVolcano =
				(VOLCANO.x - now.x) * Math.cos(now.heading) -
				(VOLCANO.z - now.z) * Math.sin(now.heading)
			expect(Math.sign(now.bank) * towardsVolcano).toBeGreaterThan(0)
			expect(now.spread).toBe(1)
		}
		const flaps = MINUTE.map((time) => dayAt(time).flap)
		expect(Math.max(...flaps)).toBeGreaterThan(0.4)
		expect(Math.min(...flaps)).toBeLessThan(-0.3)
	})

	it("starts behind the volcano, whatever the view: the Fallback picture shows no parrot (AC6.2)", () => {
		for (const viewAngle of [0, 0.7, 2, 4.5]) {
			for (const aspect of [16 / 9, 1080 / 2340]) {
				const parrot = onScreen(dayAt(0, viewAngle), viewAngle, aspect)
				const { x, z, topHeight: y } = VOLCANO
				const top = onScreen({ x, y, z }, viewAngle, aspect)
				const side = onScreen(
					{
						x: x + Math.cos(viewAngle) * CRATER_RADIUS,
						y,
						z: z - Math.sin(viewAngle) * CRATER_RADIUS,
					},
					viewAngle,
					aspect,
				)
				// The tip of the wing on the outside of the turn, which is the highest.
				const { x: atX, y: atY, z: atZ, bank, flap } = dayAt(0, viewAngle)
				const wingTip = onScreen(
					{
						x: atX - Math.sin(viewAngle) * PARROT_REACH,
						y: atY + Math.sin(flap - bank) * PARROT_REACH + 0.1,
						z: atZ - Math.cos(viewAngle) * PARROT_REACH,
					},
					viewAngle,
					aspect,
				)
				expect(parrot.y + 0.01).toBeLessThan(top.y)
				expect(wingTip.y).toBeLessThan(top.y)
				expect(Math.abs(parrot.x - top.x)).toBeLessThan(
					Math.abs(side.x - top.x) * 0.6,
				)
			}
		}
	})
})

describe("parrot at Dusk (spec 004, AC3.2)", () => {
	const STEP = 1 / 60
	// Five minutes, up to a moment when it waits in its cave.
	const TIMES = Array.from({ length: 304 * 60 }, (_, step) => step * STEP)
	const places = TIMES.map((time) => parrotAt("Dusk", time, 0))
	// Each flight, from the picture where the parrot appears to the one where it vanishes.
	const loops = places.reduce<NonNullable<(typeof places)[number]>[][]>(
		(found, place, index) => {
			if (place !== undefined) {
				if (places[index - 1] === undefined) {
					found.push([])
				}
				found.at(-1)?.push(place)
			}
			return found
		},
		[],
	)

	it("flies now and then, and is out of sight most of the time", () => {
		const share = places.filter((place) => place).length / places.length
		expect(share).toBeGreaterThan(0.1)
		expect(share).toBeLessThan(0.4)

		// Two loops a minute at least, and never the same wait.
		expect(loops.length).toBeGreaterThanOrEqual(10)
		const starts = places.flatMap((place, index) =>
			place && !places[index - 1] ? [index * STEP] : [],
		)
		const waits = starts.slice(1).map((start, index) => {
			return start - (starts[index] ?? 0)
		})
		expect(Math.max(...waits)).toBeLessThan(30)
		expect(Math.max(...waits) - Math.min(...waits)).toBeGreaterThan(4)
	})

	it("starts and ends each loop in the dark of the cave", () => {
		expect(loops).not.toHaveLength(0)
		for (const loop of loops) {
			for (const place of [loop[0], loop.at(-1)]) {
				expect(place && fromVolcano(place)).toBeLessThan(DARK_WALL - 0.4)
			}
		}
	})

	it("goes through the opening of the cave, its wings folded, and through no rock", () => {
		const sides = OPENING.map(([right]) => right)
		const feet = cavePoint(0, 0, FRONT)
		let passages = 0
		for (const place of loops.flat()) {
			const right =
				(place.x - VOLCANO.x) * Math.sin(GROOVE_ANGLE) -
				(place.z - VOLCANO.z) * Math.cos(GROOVE_ANGLE)
			const away = fromVolcano(place)
			if (away < FRONT + 0.1) {
				passages += 1
				expect(right - 0.16).toBeGreaterThan(Math.min(...sides))
				expect(right + 0.16).toBeLessThan(Math.max(...sides))
				expect(place.y - 0.16).toBeGreaterThan(feet.y)
				expect(place.y + 0.16).toBeLessThan(feet.y + 0.68)
				expect(place.spread).toBeLessThan(0.1)
			} else if (away > FRONT + 1.2) {
				expect(place.spread).toBeCloseTo(1)
				expect(fromSlope(place)).toBeGreaterThan(PARROT_REACH)
			}
		}
		expect(passages).toBeGreaterThan(loops.length)
	})

	it("makes a loop in the air over the lake, clear of the palm trees", () => {
		expect(loops).not.toHaveLength(0)
		for (const loop of loops) {
			const farthest = Math.max(...loop.map(fromVolcano))
			expect(farthest).toBeGreaterThan(VOLCANO.radius)
			// It comes back on the other side of the way it went out.
			const rights = loop.map(
				({ x, z }) =>
					(x - VOLCANO.x) * Math.sin(GROOVE_ANGLE) -
					(z - VOLCANO.z) * Math.cos(GROOVE_ANGLE),
			)
			expect(Math.max(...rights)).toBeGreaterThan(1)
			expect(Math.min(...rights)).toBeLessThan(-1)
			for (const { x, y, z } of loop) {
				for (const top of palmTops) {
					expect(Math.hypot(x - top.x, y - top.y, z - top.z)).toBeGreaterThan(
						PALM_LEAVES + PARROT_REACH / 2,
					)
				}
			}
		}
	})

	it("never jumps between two pictures, flies beak first, and is quicker on its way back", () => {
		expect(loops).not.toHaveLength(0)
		for (const loop of loops) {
			const steps = loop.slice(1).map((place, index) => {
				const before = loop[index] ?? place
				const step = {
					x: place.x - before.x,
					y: place.y - before.y,
					z: place.z - before.z,
				}
				const length = Math.hypot(step.x, step.y, step.z)
				const ahead =
					step.x * Math.sin(place.heading) + step.z * Math.cos(place.heading)
				expect(length).toBeLessThan(0.12)
				expect(ahead / Math.hypot(step.x, step.z)).toBeGreaterThan(0.95)
				expect(Math.abs(place.bank)).toBeLessThan(0.9)
				return length
			})
			const middle = Math.floor(steps.length / 2)
			const sum = (part: number[]) => part.reduce((total, step) => total + step)
			expect(sum(steps.slice(middle))).toBeGreaterThan(
				sum(steps.slice(0, middle)) * 1.1,
			)
		}
	})

	it("is in its cave when the seaplane has just moored: the Fallback picture shows no parrot (AC6.2)", () => {
		expect(places.some((place) => place)).toBe(true)
		for (let time = MOORED - 0.5; time < MOORED + 2; time += 0.1) {
			expect(parrotAt("Dusk", time, 0)).toBeUndefined()
		}
	})
})

describe("parrot at Night (spec 004, AC3.3)", () => {
	it("is nowhere to be seen", () => {
		expect(parrotAt("Day", 1, 0)).toBeDefined()
		for (const time of FIVE_MINUTES) {
			expect(parrotAt("Night", time, 0)).toBeUndefined()
		}
	})
})

describe("the moments of the Fallback pictures (spec 004, AC6.2)", () => {
	const captures = FALLBACK_CAPTURES.map(
		({ theme, timeZone, instant, sceneSeconds }) => ({
			theme,
			sceneSeconds,
			viewAngle: startingAngle(
				theme,
				resolveSky(new Date(instant), timeZone, theme, false),
			),
		}),
	)
	const WIDE = 2560 / 1440
	const PORTRAIT = 1080 / 2340
	const expectOnScreen = (
		place: { x: number; y: number; z: number },
		viewAngle: number,
	) => {
		for (const aspect of [WIDE, PORTRAIT]) {
			const seen = onScreen(place, viewAngle, aspect)
			expect(Math.abs(seen.x)).toBeLessThan(0.95)
			expect(Math.abs(seen.y)).toBeLessThan(0.95)
		}
	}

	it("show the seaplane, in flight by Day and moored at Dusk and Night", () => {
		expect(captures).toHaveLength(3)
		for (const { theme, sceneSeconds, viewAngle } of captures) {
			const seaplane = seaplaneAt(theme, sceneSeconds, viewAngle)
			expectOnScreen(seaplane, viewAngle)
			if (theme === "Day") {
				expect(seaplane.y).toBeGreaterThan(5)
			} else {
				expect(seaplane.x).toBeCloseTo(MOORING.x)
				expect(seaplane.z).toBeCloseTo(MOORING.z)
				expect(seaplane.isEngineRunning).toBe(false)
			}
		}
	})

	it("show the end of the dock at Dusk", () => {
		const dusk = captures.find(({ theme }) => theme === "Dusk")
		expect(dusk).toBeDefined()
		expectOnScreen(
			{
				x: DOCK.x + Math.sin(DOCK.rotation) * DOCK.length,
				y: DECK_HEIGHT,
				z: DOCK.z + Math.cos(DOCK.rotation) * DOCK.length,
			},
			dusk?.viewAngle ?? Number.NaN,
		)
	})

	it("show no fish and no parrot", () => {
		const day = captures.find(({ theme }) => theme === "Day")
		const dusk = captures.find(({ theme }) => theme === "Dusk")
		for (let index = 0; index < FISH; index += 1) {
			const fish = fishJumpAt(index, day?.sceneSeconds ?? Number.NaN)
			expect(fish.y).toBeLessThan(LAKE_LEVEL - 0.4)
			expect(fish.ripple).toBe(0)
		}
		// By Day, the parrot is behind the volcano at time 0: see the parrot by Day.
		expect(day?.sceneSeconds).toBe(0)
		// The script may be a picture or two early or late.
		for (const shift of [-0.5, 0, 0.5]) {
			expect(
				parrotAt("Dusk", (dusk?.sceneSeconds ?? Number.NaN) + shift, 0),
			).toBeUndefined()
		}
	})

	it("come after steps that the scene follows without falling behind", () => {
		expect(advanceTime(0, STEP_SECONDS)).toBe(STEP_SECONDS)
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

// The water of the lake that nothing hides: away from its shore, from the flank of the volcano and from
// the foot of the waterfall.
function isOnOpenWater({ x, z }: { x: number; z: number }) {
	return (
		Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.radius * 0.9 &&
		Math.hypot(x - VOLCANO.x, z - VOLCANO.z) > VOLCANO.radius + 0.1 &&
		Math.hypot(x - WATERFALL.to.x, z - WATERFALL.to.z) > 0.6
	)
}

describe("fish by Day (spec 004, AC2.1)", () => {
	const TWENTIETHS = Array.from({ length: 10 * 60 * 20 }, (_, twentieth) => {
		return twentieth / 20
	})
	const swims = Array.from({ length: FISH }, (_, index) =>
		TWENTIETHS.map((time) => fishJumpAt(index, time)),
	)
	const isOut = ({ y }: { y: number }) => y > LAKE_LEVEL
	// When each jump of a fish starts.
	const jumpsOf = (swim: ReturnType<typeof fishJumpAt>[]) =>
		TWENTIETHS.filter((_, index) => {
			const [before, now] = [swim[index - 1], swim[index]]
			return before && now && !isOut(before) && isOut(now)
		})

	it("are three, and jump about every 10 seconds, all together", () => {
		expect(FISH).toBe(3)
		const jumps = swims.flatMap(jumpsOf).sort((one, other) => one - other)
		expect(jumps.length).toBeGreaterThanOrEqual(57)
		expect(jumps.length).toBeLessThanOrEqual(63)
		const waits = jumps.slice(1).map((time, index) => {
			return time - (jumps[index] ?? 0)
		})
		expect(Math.min(...waits)).toBeGreaterThan(4)
		expect(Math.max(...waits)).toBeLessThan(17)
		// Not like a clock.
		expect(Math.max(...waits) - Math.min(...waits)).toBeGreaterThan(4)
	})

	it("each jump within a minute, never two at once", () => {
		for (const swim of swims) {
			const jumps = [0, ...jumpsOf(swim)]
			for (const [index, time] of jumps.slice(1).entries()) {
				expect(time - (jumps[index] ?? 0)).toBeLessThan(60)
			}
		}
		for (const index of TWENTIETHS.keys()) {
			const out = swims.filter((swim) => {
				const now = swim[index]
				return now !== undefined && isOut(now)
			})
			expect(out.length).toBeLessThanOrEqual(1)
		}
	})

	it("leave the lake and fall back into it in a short arc", () => {
		for (const swim of swims) {
			const heights = swim.map(({ y }) => y - LAKE_LEVEL)
			expect(Math.max(...heights)).toBeGreaterThan(0.8)
			expect(Math.max(...heights)).toBeLessThan(2)
			// Under the water, out of sight, nearly all the time.
			const share = swim.filter(isOut).length / swim.length
			expect(share).toBeLessThan(0.06)
			for (const [index, now] of swim.slice(1).entries()) {
				const before = swim[index]
				if (before && isOut(now) && isOut(before)) {
					const step = Math.hypot(now.x - before.x, now.z - before.z)
					expect(step).toBeGreaterThan(0)
					expect(step).toBeLessThan(0.15)
					expect(Math.abs(now.y - before.y)).toBeLessThan(0.5)
				}
			}
		}
	})

	it("always jump over the open water of the lake, not always at the same place", () => {
		for (const swim of swims) {
			const out = swim.filter(isOut)
			expect(out.every(isOnOpenWater)).toBe(true)
			const places = new Set(out.map(({ x }) => x.toFixed(1)))
			expect(places.size).toBeGreaterThan(5)
		}
	})

	it("fly nose first: up, then down", () => {
		for (const swim of swims) {
			for (const [index, now] of swim.slice(1).entries()) {
				const before = swim[index]
				if (before && isOut(now) && isOut(before)) {
					const [x, z] = [now.x - before.x, now.z - before.z]
					const step = Math.hypot(x, z)
					expect(x / step).toBeCloseTo(Math.sin(now.heading), 1)
					expect(z / step).toBeCloseTo(Math.cos(now.heading), 1)
					const climb = now.y - before.y
					if (Math.abs(climb) > 0.02) {
						expect(Math.sign(now.pitch)).toBe(Math.sign(climb))
					}
				}
			}
		}
	})

	it("leave a ring on the water where they fall, which widens until it is gone", () => {
		for (const swim of swims) {
			expect(Math.max(...swim.map(({ ripple }) => ripple))).toBeGreaterThan(0.9)
			for (const [index, now] of swim.slice(1).entries()) {
				const before = swim[index]
				if (!before || now.ripple === 0) {
					continue
				}
				// It starts as the fish goes under, and stays at that place.
				expect(isOut(now)).toBe(false)
				expect(now.ripple).toBeGreaterThan(before.ripple)
				expect(isOnOpenWater(now)).toBe(true)
				if (before.ripple > 0) {
					expect(now.x).toBe(before.x)
					expect(now.z).toBe(before.z)
				}
			}
		}
	})
})

describe("hearts at Dusk (spec 004, AC2.2)", () => {
	const lives = Array.from({ length: HEARTS }, (_, index) =>
		FIVE_MINUTES.map((time) => heartAt(index, time)),
	)
	const seen = lives.flatMap((life) =>
		life.filter(({ opacity }) => opacity > 0),
	)

	it("rise from the water of the lake, and only rise", () => {
		expect(seen.length).toBeGreaterThan(0)
		expect(Math.min(...seen.map(({ y }) => y))).toBeLessThan(LAKE_LEVEL + 0.1)
		expect(Math.min(...seen.map(({ y }) => y))).toBeGreaterThanOrEqual(
			LAKE_LEVEL - 0.01,
		)
		expect(Math.max(...seen.map(({ y }) => y))).toBeGreaterThan(LAKE_LEVEL + 1)
		for (const life of lives) {
			for (const [index, now] of life.slice(1).entries()) {
				const before = life[index]
				if (before && before.opacity > 0 && now.opacity > 0) {
					expect(now.y).toBeGreaterThan(before.y)
					// They sway a little as they rise, and never jump.
					expect(Math.hypot(now.x - before.x, now.z - before.z)).toBeLessThan(
						0.05,
					)
				}
			}
		}
	})

	it('are all of the same size, smaller than the "z" of the Night', () => {
		const sizes = new Set(seen.map(({ size }) => size))
		expect(sizes.size).toBe(1)
		const letters = Array.from({ length: 101 }, (_, percent) => {
			return sleepBubbleAt(percent / 100).size
		})
		const mean = letters.reduce((sum, size) => sum + size, 0) / letters.length
		expect([...sizes][0]).toBeLessThan(mean * 0.8)
	})

	it("fade away before they vanish, and come back at another place", () => {
		for (const life of lives) {
			for (const [index, now] of life.slice(1).entries()) {
				const before = life[index]
				if (before && now.opacity === 0 && before.opacity > 0) {
					expect(before.opacity).toBeLessThan(0.15)
				}
			}
			const places = new Set(
				life
					.filter(({ opacity, y }) => opacity > 0 && y < LAKE_LEVEL + 0.1)
					.map(({ x }) => x.toFixed(1)),
			)
			expect(places.size).toBeGreaterThan(3)
		}
		expect(seen.every(isOnOpenWater)).toBe(true)
	})

	it("rise now and then: a few at a time, and sometimes none", () => {
		const numbers = FIVE_MINUTES.map(
			(_, index) =>
				lives.filter((life) => (life[index]?.opacity ?? 0) > 0).length,
		)
		expect(Math.min(...numbers)).toBe(0)
		expect(Math.max(...numbers)).toBeGreaterThanOrEqual(2)
		expect(Math.max(...numbers)).toBeLessThanOrEqual(3)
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
