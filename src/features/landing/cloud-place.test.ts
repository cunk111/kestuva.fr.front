import { describe, expect, it } from "vitest"
import { type Cloud, placeCloud } from "./cloud-place"
import { type Direction, skyDirection } from "./starting-view"
import { resolveSky } from "./theme/resolve-sky"

const DEGREE = Math.PI / 180
const DRAWS = 5_000
// The sun is the wider of the two bodies of the sky: 0.044 radians from its centre to its edge.
const SUN_RADIUS = 0.044 / DEGREE

const NOW = new Date("2026-12-23T12:00:00Z")
const MOON = skyDirection(
	"Night",
	resolveSky(NOW, "Europe/Paris", "Night", true),
)
const DUSK_SUN = skyDirection(
	"Dusk",
	resolveSky(NOW, "Europe/Paris", "Dusk", true),
)

// Gives the numbers one after the other, then starts again.
function sequence(...numbers: number[]) {
	let next = 0
	return () => {
		const number = numbers[next % numbers.length] ?? 0
		next += 1
		return number
	}
}

// Random enough to try many clouds, and the same at every run.
function shuffled(seed: number) {
	let state = seed
	return () => {
		state = (state * 48271) % 2147483647
		return state / 2147483647
	}
}

function draw(avoid: readonly Direction[]) {
	const random = shuffled(29)
	return Array.from({ length: DRAWS }, () => placeCloud(random, avoid))
}

function heightOf({ direction: [x, y, z] }: Cloud) {
	return Math.atan2(y, Math.hypot(x, z)) / DEGREE
}

function degreesBetween(a: Direction, b: Direction) {
	const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
	return Math.acos(Math.min(1, dot)) / DEGREE
}

describe("placeCloud", () => {
	it("gives a known cloud for known random numbers", () => {
		// Halfway through the sizes, a quarter of a turn to the right, at the lowest height.
		const { direction, width } = placeCloud(sequence(0.5, 0.25, 0), [])

		expect(width).toBeCloseTo(10)
		expect(direction[0]).toBeCloseTo(Math.cos(2.5 * DEGREE))
		expect(direction[1]).toBeCloseTo(Math.sin(2.5 * DEGREE))
		expect(direction[2]).toBeCloseTo(0)
	})

	it("changes the size and the place of the cloud with the random numbers (AC4.2)", () => {
		const one = placeCloud(sequence(0.1, 0.3, 0.2), [])
		const other = placeCloud(sequence(0.8, 0.7, 0.9), [])

		expect(one.width).not.toBeCloseTo(other.width)
		expect(degreesBetween(one.direction, other.direction)).toBeGreaterThan(90)
	})

	it("draws another cloud when the first one is in front of the moon (AC4.3)", () => {
		// The first three numbers put the cloud 6° to the left of straight ahead, where the moon is.
		const random = sequence(0.5, 354 / 360, 0, 0.5, 0.5, 0)

		const { direction } = placeCloud(random, [MOON])

		expect(degreesBetween(direction, MOON)).toBeGreaterThan(150)
	})

	it("never covers the moon or the Dusk sun (AC4.3)", () => {
		const gaps = draw([MOON, DUSK_SUN]).flatMap(({ direction, width }) =>
			[MOON, DUSK_SUN].map(
				(body) => degreesBetween(direction, body) - width / 2,
			),
		)

		expect(Math.min(...gaps)).toBeGreaterThan(SUN_RADIUS)
	})

	it("puts the cloud on every side of the island, low over the sea (AC4.1)", () => {
		const clouds = draw([MOON, DUSK_SUN])
		const eighths = new Set(
			clouds.map(({ direction: [x, , z] }) =>
				Math.floor(((Math.atan2(z, x) / DEGREE + 360) % 360) / 45),
			),
		)

		expect(eighths.size).toBe(8)
		expect(Math.min(...clouds.map(heightOf))).toBeGreaterThan(2)
		expect(Math.max(...clouds.map(heightOf))).toBeLessThan(6)
	})
})
