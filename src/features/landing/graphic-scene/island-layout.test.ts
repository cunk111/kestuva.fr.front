import { describe, expect, it } from "vitest"
import {
	BUSHES,
	CAMPFIRE,
	DERELICT_BOAT,
	DOCK,
	groundHeight,
	HAMMOCK,
	HERMIT_CRABS,
	HUT,
	ISLAND_RADIUS,
	LAKE,
	LAKE_LEVEL,
	MOORING,
	outlineRadius,
	PALM_TREES,
	type Place,
	ROCKS,
	TREASURE_CHEST,
	VOLCANO,
	WATERFALL,
} from "./island-layout"

const ANGLES = Array.from({ length: 360 }, (_, degrees) => {
	return (degrees * Math.PI) / 180
})

const distance = (one: Place, other: Place) =>
	Math.hypot(one.x - other.x, one.z - other.z)

const shareOfTheWayToTheSea = ({ x, z }: Place) =>
	Math.hypot(x, z) / outlineRadius(Math.atan2(z, x))

const aroundOf = ({ x, z, radius }: Place & { radius: number }) =>
	ANGLES.map((angle) => ({
		x: x + Math.cos(angle) * radius,
		z: z + Math.sin(angle) * radius,
	}))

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

	it("is about 1.8 times as broad as the island of spec 001 (AC1.1, plan 003 D2)", () => {
		expect(ISLAND_RADIUS / 5).toBeGreaterThan(1.7)
		expect(ISLAND_RADIUS / 5).toBeLessThan(1.9)
	})

	it("has 12 palm trees (AC3.3)", () => {
		expect(PALM_TREES).toHaveLength(12)
	})

	it("has 2 hermit crabs and 4 rocks (AC3.4)", () => {
		expect(HERMIT_CRABS).toHaveLength(2)
		expect(ROCKS).toHaveLength(4)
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

	it("hangs the hammock near the hut (AC3.3)", () => {
		for (const index of HAMMOCK.between) {
			const tree = PALM_TREES[index]
			expect(tree && distance(tree, HUT)).toBeLessThan(4)
		}
	})

	it("keeps the treasure chest and the campfire in front of the hut", () => {
		for (const { x, z } of [TREASURE_CHEST, CAMPFIRE]) {
			expect(z).toBeGreaterThan(HUT.z)
			expect(distance({ x, z }, HUT)).toBeLessThan(4)
		}
	})

	it("leaves room around everything that stands on the sand", () => {
		// Half the width of each object, in scene units.
		const objects = [
			{ ...HUT, size: 1.3 },
			{ ...VOLCANO, size: VOLCANO.radius },
			{ ...LAKE, size: LAKE.radius },
			{ ...TREASURE_CHEST, size: 0.5 },
			{ ...CAMPFIRE, size: 0.5 },
			...PALM_TREES.map((tree) => ({ ...tree, size: 0.25 })),
			...HERMIT_CRABS.map((crab) => ({ ...crab, size: 0.25 })),
			...ROCKS,
		]

		for (const [index, one] of objects.entries()) {
			for (const other of objects.slice(index + 1)) {
				// The waterfall joins the volcano and the lake, which touch each other.
				const isWaterfall = one.x === VOLCANO.x && other.x === LAKE.x
				if (!isWaterfall) {
					expect(distance(one, other)).toBeGreaterThan(one.size + other.size)
				}
			}
		}
	})

	it("puts everything on the beach", () => {
		for (const place of [
			HUT,
			TREASURE_CHEST,
			CAMPFIRE,
			...PALM_TREES,
			...HERMIT_CRABS,
			...aroundOf(LAKE),
		]) {
			expect(shareOfTheWayToTheSea(place)).toBeLessThan(0.85)
		}
	})

	it("has a volcano much broader than it is high", () => {
		expect((VOLCANO.radius * 2) / VOLCANO.topHeight).toBeGreaterThan(1.2)
	})

	it("has a volcano that rises above the palm trees", () => {
		const tops = PALM_TREES.map((tree) => groundHeight(tree) + tree.height)
		// The leaves arch higher than the top of the trunk.
		expect(VOLCANO.topHeight).toBeGreaterThan(Math.max(...tops) + 1)
	})

	it("keeps the rocks and the foot of the volcano out of the sea", () => {
		for (const place of [...ROCKS, ...aroundOf(VOLCANO)]) {
			expect(shareOfTheWayToTheSea(place)).toBeLessThan(0.95)
		}
	})

	it("has a hollow in the sand where the lake lies, above the level of the sea", () => {
		const shore = Math.min(...aroundOf(LAKE).map(groundHeight))

		expect(groundHeight(LAKE)).toBeLessThan(shore - 0.2)
		expect(groundHeight(LAKE)).toBeGreaterThan(0.1)
	})

	it("runs the waterfall down the left flank of the volcano, as seen from the front of the hut, into the lake (AC2.1)", () => {
		const { from, to } = WATERFALL

		expect(from.x).toBeLessThan(VOLCANO.x)
		expect(distance(from, VOLCANO)).toBeGreaterThan(1.7)
		expect(distance(from, VOLCANO)).toBeLessThan(VOLCANO.radius)
		expect(to.x).toBeLessThan(from.x)
		expect(distance(to, LAKE)).toBeLessThan(LAKE.radius * 0.8)
	})

	it("puts the lake between the volcano and the hut (AC2.1)", () => {
		const across = { x: HUT.x - VOLCANO.x, z: HUT.z - VOLCANO.z }
		const share =
			((LAKE.x - VOLCANO.x) * across.x + (LAKE.z - VOLCANO.z) * across.z) /
			distance(HUT, VOLCANO) ** 2

		expect(share).toBeGreaterThan(0.2)
		expect(share).toBeLessThan(0.8)
	})

	it("keeps the water of the lake inside its shore, above the bottom of its hollow", () => {
		const shore = Math.min(...aroundOf(LAKE).map(groundHeight))

		expect(LAKE_LEVEL).toBeLessThan(shore)
		expect(LAKE_LEVEL).toBeGreaterThan(groundHeight(LAKE) + 0.15)
	})

	it("joins the lake to the foot of the volcano, with no sand between them", () => {
		expect(distance(LAKE, VOLCANO)).toBeLessThan(
			LAKE.radius + VOLCANO.radius - 0.7,
		)
	})

	it("puts a dock to the left of the hut, from the sand to the sea, long enough for a small seaplane (AC3.1)", () => {
		const at = (along: number): Place => ({
			x: DOCK.x + Math.sin(DOCK.rotation) * along,
			z: DOCK.z + Math.cos(DOCK.rotation) * along,
		})

		expect(DOCK.x).toBeLessThan(HUT.x - 2)
		expect(shareOfTheWayToTheSea(at(0))).toBeLessThan(0.85)
		// Towards the viewer, with at least 3 units over the water.
		expect(at(DOCK.length).z).toBeGreaterThan(HUT.z)
		expect(shareOfTheWayToTheSea(at(DOCK.length - 3))).toBeGreaterThan(1)

		const objects = [
			{ ...HUT, size: 1.3 },
			{ ...LAKE, size: LAKE.radius },
			{ ...TREASURE_CHEST, size: 0.5 },
			...PALM_TREES.map((tree) => ({ ...tree, size: 0.25 })),
			...ROCKS,
		]
		for (const object of objects) {
			for (let along = 0; along <= DOCK.length; along += 0.2) {
				expect(distance(object, at(along))).toBeGreaterThan(
					object.size + DOCK.width / 2,
				)
			}
		}
	})

	it("moors the seaplane across the end of the dock, over the sea (spec 004, D5)", () => {
		const { sin, cos } = Math
		const { x, z, heading } = MOORING
		// Across: at a right angle to the dock.
		expect(cos(heading - DOCK.rotation)).toBeCloseTo(0)

		// Its hull, about 0.35 wide on each side there, lies just beyond the last plank.
		const fromStart = {
			along:
				(x - DOCK.x) * sin(DOCK.rotation) + (z - DOCK.z) * cos(DOCK.rotation),
			across:
				(x - DOCK.x) * cos(DOCK.rotation) - (z - DOCK.z) * sin(DOCK.rotation),
		}
		expect(fromStart.along - DOCK.length).toBeGreaterThan(0.4)
		expect(fromStart.along - DOCK.length).toBeLessThan(0.7)
		// The dock meets it behind the wing, which is in front of its middle.
		expect(fromStart.across).toBeGreaterThan(0.6)
		expect(fromStart.across).toBeLessThan(1.2)

		// Its nose, its tail and the tips of its wing are over the water, clear of the sand.
		for (const [ahead, left] of [
			[1.7, 0],
			[-2, 0],
			[0.3, 2.45],
			[0.3, -2.45],
		] as const) {
			const end = {
				x: x + sin(heading) * ahead + cos(heading) * left,
				z: z + cos(heading) * ahead - sin(heading) * left,
			}
			expect(shareOfTheWayToTheSea(end)).toBeGreaterThan(1.05)
		}
	})

	it("leaves the derelict boat half on the sand, on the far side of the island, hidden from the front of the hut (AC3.2)", () => {
		const { x, z, rotation, length } = DERELICT_BOAT
		const fromShore = (along: number) => {
			const place = {
				x: x + Math.sin(rotation) * along,
				z: z + Math.cos(rotation) * along,
			}
			return (
				Math.hypot(place.x, place.z) -
				outlineRadius(Math.atan2(place.z, place.x))
			)
		}
		const ends = [fromShore(-length / 2), fromShore(length / 2)]

		expect(Math.abs(fromShore(0))).toBeLessThan(0.2)
		expect(Math.min(...ends)).toBeLessThan(-0.6)
		expect(Math.max(...ends)).toBeGreaterThan(0.6)
		for (const side of [-1, 0, 1]) {
			const place = {
				x: x + (Math.sin(rotation) * side * length) / 2,
				z: z + (Math.cos(rotation) * side * length) / 2,
			}
			expect(distance(place, VOLCANO)).toBeGreaterThan(VOLCANO.radius + 0.3)
		}

		// As seen from the front of the hut: how far behind the volcano, and how far to its side.
		const front = { x: Math.sin(HUT.rotation), z: Math.cos(HUT.rotation) }
		const behind = (VOLCANO.x - x) * front.x + (VOLCANO.z - z) * front.z
		const aside = (x - VOLCANO.x) * front.z - (z - VOLCANO.z) * front.x
		expect(behind).toBeGreaterThan(VOLCANO.radius)
		expect(Math.abs(aside) + length / 2).toBeLessThan(VOLCANO.radius * 0.7)
	})

	it("grows 5 to 7 bushes on the sand around the lake, and leaves the waterfall in view (AC3.5)", () => {
		expect(BUSHES.length).toBeGreaterThanOrEqual(5)
		expect(BUSHES.length).toBeLessThanOrEqual(7)

		const objects = [
			{ ...HUT, size: 1.3 },
			{ ...VOLCANO, size: VOLCANO.radius },
			{ ...TREASURE_CHEST, size: 0.5 },
			...PALM_TREES.map((tree) => ({ ...tree, size: 0.25 })),
			...ROCKS,
		]
		for (const [index, bush] of BUSHES.entries()) {
			const fromWater = distance(bush, LAKE) - LAKE.radius
			expect(fromWater).toBeGreaterThan(0)
			expect(fromWater).toBeLessThan(0.7)
			expect(shareOfTheWayToTheSea(bush)).toBeLessThan(0.85)
			expect(distance(bush, WATERFALL.to)).toBeGreaterThan(1.5)
			for (const object of objects) {
				expect(distance(bush, object)).toBeGreaterThan(object.size + 0.3)
			}
			for (const other of BUSHES.slice(index + 1)) {
				expect(distance(bush, other)).toBeGreaterThan(0.8)
			}
		}
	})
})
