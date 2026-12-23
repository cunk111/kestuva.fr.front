import { describe, expect, it } from "vitest"
import {
	CALIBRATION_INSTANT,
	DUSK_SUN_HEIGHT,
	LOW_SUN_HEIGHT,
	resolveSky,
	type Sky,
	THINNEST_CRESCENT,
} from "./resolve-sky"
import { sunPosition } from "./sun-position"
import { type CalendarDate, solarNoon, sunTimes } from "./sun-times"

// The reference places of the time zone database, as reference-places.ts has them.
const PARIS = { latitude: 48.8667, longitude: 2.3333 }

function sunAt(instant: Date) {
	return sunPosition(instant, PARIS.latitude, PARIS.longitude)
}

function sunsetInParis(date: CalendarDate) {
	const times = sunTimes(date, PARIS.latitude, PARIS.longitude)
	if (times.kind !== "sunrise-and-sunset") {
		throw new Error("Paris always has a sunset")
	}
	return times.sunset
}

function expectSun(
	sky: Sky,
	expected: { azimuth: number; height: number },
	isLow = false,
) {
	expect(sky.kind).toBe("sun")
	if (sky.kind !== "sun") {
		return
	}
	expect(sky.azimuth).toBeCloseTo(expected.azimuth, 6)
	expect(sky.height).toBeCloseTo(expected.height, 6)
	expect(sky.isLow).toBe(isLow)
}

function moonOf(sky: Sky) {
	expect(sky.kind).toBe("moon")
	if (sky.kind !== "moon") {
		throw new Error("unreachable: the assertion above has failed")
	}
	return sky
}

// The share of the moon's disc that is lit, for a phase from 0 to 1.
function litShare(phase: number) {
	return (1 - Math.cos(2 * Math.PI * phase)) / 2
}

const DEFAULT_DAY_SUN = sunAt(CALIBRATION_INSTANT)
const DEFAULT_DUSK_SUN = {
	azimuth: sunAt(sunsetInParis({ year: 2027, month: 3, day: 20 })).azimuth,
	height: DUSK_SUN_HEIGHT,
}

// Instants are written in UTC, with the local time they stand for.
describe("resolveSky", () => {
	it("gives a moon and no sun for the Night Theme in Europe/Paris", () => {
		// 23:30 in Paris (UTC+2).
		const sky = resolveSky(
			new Date("2026-06-21T21:30:00Z"),
			"Europe/Paris",
			"Night",
			false,
		)

		expect(sky.kind).toBe("moon")
	})

	it("puts the sun where it really is for Day, following the time of day (AC1.1)", () => {
		const now = new Date("2026-06-21T10:00:00Z")

		expectSun(resolveSky(now, "Europe/Paris", "Day", false), sunAt(now))
	})

	// Sunrise and sunset in Paris on 2026-06-21, from api.sunrise-sunset.org (as in sun-times.test.ts):
	// the sun's centre is then 0.833° below the horizon, but the Theme already counts it as risen.
	it.each([
		["sunrise", "2026-06-21T03:46:55Z"],
		["sunset", "2026-06-21T19:57:54Z"],
	])(
		"puts the sun on the horizon, in its real direction and low, at %s (AC1.1)",
		(_moment, instant) => {
			const now = new Date(instant)

			expectSun(
				resolveSky(now, "Europe/Paris", "Day", false),
				{ azimuth: sunAt(now).azimuth, height: 0 },
				true,
			)
		},
	)

	it("keeps the sun low for a few minutes after sunrise, then not (AC1.1)", () => {
		const sunrise = Date.parse("2026-06-21T03:46:55Z")
		const seen = { onTheHorizon: 0, lowAboveIt: 0, high: 0 }

		for (let minute = 0; minute <= 40; minute += 1) {
			const now = new Date(sunrise + minute * 60_000)
			const real = sunAt(now)
			const sky = resolveSky(now, "Europe/Paris", "Day", false)

			if (real.height < 0) {
				seen.onTheHorizon += 1
				expectSun(sky, { azimuth: real.azimuth, height: 0 }, true)
			} else if (real.height < LOW_SUN_HEIGHT) {
				seen.lowAboveIt += 1
				expectSun(sky, real, true)
			} else {
				seen.high += 1
				expectSun(sky, real, false)
			}
		}
		// Each case happens, and the sun is low above the horizon for "a few minutes".
		expect(seen.onTheHorizon).toBeGreaterThan(0)
		expect(seen.lowAboveIt).toBeGreaterThanOrEqual(3)
		expect(seen.lowAboveIt).toBeLessThanOrEqual(15)
		expect(seen.high).toBeGreaterThan(0)
	})

	it("puts the sun at today's solar noon for Day chosen by hand (AC1.2)", () => {
		// 23:30 in Paris: the Theme toggle was used at night.
		const now = new Date("2026-06-21T21:30:00Z")
		const noon = solarNoon({ year: 2026, month: 6, day: 21 }, PARIS.longitude)

		expectSun(resolveSky(now, "Europe/Paris", "Day", true), sunAt(noon))
	})

	it.each([
		["following the time of day", "2026-06-21T20:13:00Z", false],
		["chosen by hand at noon", "2026-06-21T10:00:00Z", true],
	])(
		"puts the sun in the direction of today's sunset, its centre just below the horizon, for Dusk %s (AC1.3)",
		(_how, instant, isChosenByHand) => {
			const sky = resolveSky(
				new Date(instant),
				"Europe/Paris",
				"Dusk",
				isChosenByHand,
			)

			expectSun(sky, {
				azimuth: sunAt(sunsetInParis({ year: 2026, month: 6, day: 21 }))
					.azimuth,
				height: DUSK_SUN_HEIGHT,
			})
			expect(DUSK_SUN_HEIGHT).toBeLessThan(0)
			expect(DUSK_SUN_HEIGHT).toBeGreaterThan(-3)
		},
	)

	it.each([
		["for UTC", "2026-06-21T10:00:00Z", "UTC", false],
		["for an unknown time zone", "2026-06-21T10:00:00Z", undefined, false],
		[
			"for Day chosen by hand during a polar night",
			"2026-12-21T12:00:00Z",
			"Arctic/Longyearbyen",
			true,
		],
		[
			"for Day following the time of day during a polar night (AC2.4)",
			"2026-12-21T11:00:00Z",
			"Arctic/Longyearbyen",
			false,
		],
	])(
		"puts the sun at the default position of Day %s",
		(_case, instant, timeZone, isChosenByHand) => {
			expectSun(
				resolveSky(new Date(instant), timeZone, "Day", isChosenByHand),
				DEFAULT_DAY_SUN,
			)
		},
	)

	it.each([
		["for UTC", "2026-06-21T20:13:00Z", "UTC", true],
		[
			"for Dusk chosen by hand during a polar day",
			"2026-06-21T12:00:00Z",
			"Arctic/Longyearbyen",
			true,
		],
	])(
		"puts the sun at the default position of Dusk %s",
		(_case, instant, timeZone, isChosenByHand) => {
			expectSun(
				resolveSky(new Date(instant), timeZone, "Dusk", isChosenByHand),
				DEFAULT_DUSK_SUN,
			)
		},
	)

	it("has the default Day sun of Paris at 14:00 on the March equinox, south-south-west (D2, D7)", () => {
		expect(DEFAULT_DAY_SUN.azimuth).toBeGreaterThan(190)
		expect(DEFAULT_DAY_SUN.azimuth).toBeLessThan(210)
		expect(DEFAULT_DAY_SUN.height).toBeGreaterThan(30)
		expect(DEFAULT_DAY_SUN.height).toBeLessThan(45)
	})

	it("shows the thinnest crescent instead of a dark moon on the night of a new moon (AC2.3)", () => {
		// 23:30 in Paris on 2026-08-12, the day of a new moon.
		const moon = moonOf(
			resolveSky(
				new Date("2026-08-12T21:30:00Z"),
				"Europe/Paris",
				"Night",
				false,
			),
		)

		expect(litShare(moon.phase)).toBeCloseTo(THINNEST_CRESCENT, 6)
	})

	it("shows the real phase on the night of a full moon (AC2.3)", () => {
		// 23:30 in Paris on 2026-03-03 (UTC+1), the day of a full moon.
		const moon = moonOf(
			resolveSky(
				new Date("2026-03-03T22:30:00Z"),
				"Europe/Paris",
				"Night",
				false,
			),
		)

		expect(Math.abs(moon.phase - 0.5)).toBeLessThan(0.02)
	})

	it("gives the same phase all through the same local date", () => {
		// 00:30 and 23:30 in Paris on 2026-03-06 (UTC+1).
		const early = moonOf(
			resolveSky(
				new Date("2026-03-05T23:30:00Z"),
				"Europe/Paris",
				"Night",
				false,
			),
		)
		const late = moonOf(
			resolveSky(
				new Date("2026-03-06T22:30:00Z"),
				"Europe/Paris",
				"Night",
				false,
			),
		)

		expect(early.phase).toBe(late.phase)
	})

	it.each([
		["a waxing moon in Paris", "right", "2026-08-15T21:30:00Z", "Europe/Paris"],
		["a waning moon in Paris", "left", "2026-03-06T22:30:00Z", "Europe/Paris"],
		[
			"a waxing moon in Sydney",
			"left",
			"2026-08-15T11:00:00Z",
			"Australia/Sydney",
		],
		[
			"a waxing moon in UTC, seen as from the north,",
			"right",
			"2026-08-15T21:30:00Z",
			"UTC",
		],
	])("lights %s on the %s", (_case, litSide, instant, timeZone) => {
		const moon = moonOf(resolveSky(new Date(instant), timeZone, "Night", false))

		expect(moon.litSide).toBe(litSide)
	})
})
