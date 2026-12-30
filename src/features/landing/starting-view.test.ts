import { describe, expect, it } from "vitest"
import { resolveSky, type Sky } from "@/features/theme/resolve-sky"
import {
	BODY_IN_VIEW,
	type Direction,
	LOWEST_LIGHT_HEIGHT,
	lightDirection,
	MOON_HEIGHT,
	skyDirection,
	startingAngle,
	turnToStartingView,
} from "./starting-view"

const DEGREE = Math.PI / 180
const HALF_A_DEGREE = 0.5 * DEGREE

// From -180° (excluded) to 180°.
function signedDegrees(radians: number) {
	const degrees = (((radians / DEGREE) % 360) + 360) % 360
	return degrees > 180 ? degrees - 360 : degrees
}

// Where a direction of the scene lies as seen from a view turned by an angle: 0 straight ahead,
// growing to the right. Written here from the geometry, not with turnToStartingView.
function seenFrom(angle: number, [x, , z]: Direction) {
	const right = Math.cos(angle) * x - Math.sin(angle) * z
	const ahead = -(Math.sin(angle) * x + Math.cos(angle) * z)
	return signedDegrees(Math.atan2(right, ahead))
}

function heightOf([x, y, z]: Direction) {
	return Math.atan2(y, Math.hypot(x, z)) / DEGREE
}

function sunAt(azimuth: number, height: number): Sky {
	return { kind: "sun", azimuth, height, isLow: false }
}

describe("startingAngle", () => {
	it("is the starting angle of spec 001 for Day in Europe/Paris at 2027-03-20 13:00 UTC, the calibration of D2", () => {
		const sky = resolveSky(
			new Date("2027-03-20T13:00:00Z"),
			"Europe/Paris",
			"Day",
			false,
		)

		const angle = startingAngle("Day", sky)

		expect(Math.abs(signedDegrees(angle))).toBeLessThanOrEqual(
			HALF_A_DEGREE / DEGREE,
		)
	})

	it("puts the Day sun behind the viewer's left shoulder, wherever it is, as the light of 001", () => {
		// 09:00 in Tokyo: the sun is in the east, far from the sun of the calibration.
		const sky = resolveSky(
			new Date("2026-06-21T00:00:00Z"),
			"Asia/Tokyo",
			"Day",
			false,
		)

		const angle = startingAngle("Day", sky)

		expect(seenFrom(angle, skyDirection("Day", sky))).toBeCloseTo(
			BODY_IN_VIEW.Day,
			6,
		)
		expect(BODY_IN_VIEW.Day).toBeGreaterThan(-180)
		expect(BODY_IN_VIEW.Day).toBeLessThan(-90)
	})

	it("lands the direction of the sunset slightly left of the centre at Dusk, within a portrait phone's view", () => {
		// 15 minutes after sunset in Paris.
		const sky = resolveSky(
			new Date("2026-06-21T20:13:00Z"),
			"Europe/Paris",
			"Dusk",
			false,
		)

		const angle = startingAngle("Dusk", sky)

		expect(seenFrom(angle, skyDirection("Dusk", sky))).toBeCloseTo(
			BODY_IN_VIEW.Dusk,
			6,
		)
		// A portrait phone shows about 8° on each side of the centre.
		expect(BODY_IN_VIEW.Dusk).toBeLessThan(0)
		expect(BODY_IN_VIEW.Dusk).toBeGreaterThan(-8)
	})

	it("opens the Night on the starting view of 001, facing the moon slightly left of the centre, low over the sea", () => {
		const sky = resolveSky(
			new Date("2026-06-21T21:30:00Z"),
			"Europe/Paris",
			"Night",
			false,
		)

		const angle = startingAngle("Night", sky)
		const moon = skyDirection("Night", sky)

		expect(signedDegrees(angle)).toBeCloseTo(0, 6)
		expect(seenFrom(angle, moon)).toBeCloseTo(BODY_IN_VIEW.Night, 6)
		expect(BODY_IN_VIEW.Night).toBeLessThan(0)
		expect(BODY_IN_VIEW.Night).toBeGreaterThan(-8)
		expect(heightOf(moon)).toBeCloseTo(MOON_HEIGHT, 6)
		expect(MOON_HEIGHT).toBeGreaterThan(0)
		expect(MOON_HEIGHT).toBeLessThan(3)
	})
})

describe("skyDirection", () => {
	it("keeps the sun's height, and puts east a quarter turn to the right of north", () => {
		const north = skyDirection("Day", sunAt(0, 10))
		const east = skyDirection("Day", sunAt(90, 10))

		expect(heightOf(north)).toBeCloseTo(10, 6)
		expect(heightOf(east)).toBeCloseTo(10, 6)
		expect(
			signedDegrees((seenFrom(0, east) - seenFrom(0, north)) * DEGREE),
		).toBeCloseTo(90, 6)
	})

	it("gives a direction of length 1", () => {
		const [x, y, z] = skyDirection("Dusk", sunAt(300, -1.5))

		expect(Math.hypot(x, y, z)).toBeCloseTo(1, 9)
	})
})

describe("lightDirection", () => {
	it("raises a low sun to the lowest height of the light, in the same direction (D3)", () => {
		const low = skyDirection("Day", sunAt(120, 2))

		const light = lightDirection(low)

		expect(heightOf(light)).toBeCloseTo(LOWEST_LIGHT_HEIGHT, 6)
		expect(seenFrom(0, light)).toBeCloseTo(seenFrom(0, low), 6)
		expect(Math.hypot(...light)).toBeCloseTo(1, 9)
	})

	it("leaves a high sun where it is", () => {
		const high = skyDirection("Day", sunAt(200, 40))

		const light = lightDirection(high)

		for (const [axis, value] of light.entries()) {
			expect(value).toBeCloseTo(high[axis] ?? Number.NaN, 9)
		}
	})
})

describe("turnToStartingView", () => {
	it("leaves a direction alone for the starting view of 001", () => {
		expect(turnToStartingView([0.3, 0.5, -0.8], 0)).toEqual([0.3, 0.5, -0.8])
	})

	it("turns what is straight ahead with the view, for a view that starts a quarter turn to the right", () => {
		const [x, y, z] = turnToStartingView([0, 0.2, -1], Math.PI / 2)

		expect(x).toBeCloseTo(-1, 9)
		expect(y).toBeCloseTo(0.2, 9)
		expect(z).toBeCloseTo(0, 9)
	})
})
