import { describe, expect, it } from "vitest"
import { sunPosition } from "./sun-position"
import { solarNoon } from "./sun-times"

const PARIS = { latitude: 48.8566, longitude: 2.3522 }
const SYDNEY = { latitude: -33.8688, longitude: 151.2093 }
const LONGYEARBYEN = { latitude: 78.2232, longitude: 15.6267 }
const HALF_A_DAY_IN_MS = 12 * 60 * 60 * 1000

// The shortest way from one azimuth to another, so that 359° and 1° are 2° apart.
function azimuthGap(a: number, b: number) {
	const gap = Math.abs(a - b) % 360
	return Math.min(gap, 360 - gap)
}

describe("sunPosition", () => {
	it("puts the sun due south at 41.1° at the solar noon of the March equinox in Paris, within 0.5°", () => {
		const noon = solarNoon({ year: 2027, month: 3, day: 20 }, PARIS.longitude)

		const sun = sunPosition(noon, PARIS.latitude, PARIS.longitude)

		expect(azimuthGap(sun.azimuth, 180)).toBeLessThanOrEqual(0.5)
		// On the equinox the sun stands over the equator: at noon, its height is 90° minus the latitude.
		expect(Math.abs(sun.height - 41.1)).toBeLessThanOrEqual(0.5)
	})

	// Reference instants: api.sunrise-sunset.org, the same source as sun-times.test.ts. It counts
	// sunrise and sunset when the sun's centre is 0.833° below the horizon, and sunPosition gives the
	// true height, without refraction.
	it.each([
		["sunrise", "2026-06-21T03:46:55Z"],
		["sunset", "2026-06-21T19:57:54Z"],
	])(
		"puts the sun's centre about 0.833° below the horizon at %s in Paris on 2026-06-21",
		(_moment, instant) => {
			const sun = sunPosition(
				new Date(instant),
				PARIS.latitude,
				PARIS.longitude,
			)

			expect(Math.abs(sun.height - -0.833)).toBeLessThanOrEqual(0.2)
		},
	)

	it("has the sun rise in the north-east and set in the north-west in Paris at the June solstice", () => {
		const sunrise = sunPosition(
			new Date("2026-06-21T03:46:55Z"),
			PARIS.latitude,
			PARIS.longitude,
		)
		const sunset = sunPosition(
			new Date("2026-06-21T19:57:54Z"),
			PARIS.latitude,
			PARIS.longitude,
		)

		expect(sunrise.azimuth).toBeGreaterThan(0)
		expect(sunrise.azimuth).toBeLessThan(90)
		expect(sunset.azimuth).toBeGreaterThan(270)
		expect(sunset.azimuth).toBeLessThan(360)
	})

	it("puts the noon sun to the north, almost overhead, in Sydney at the December solstice", () => {
		const noon = solarNoon({ year: 2026, month: 12, day: 21 }, SYDNEY.longitude)

		const sun = sunPosition(noon, SYDNEY.latitude, SYDNEY.longitude)

		expect(azimuthGap(sun.azimuth, 0)).toBeLessThanOrEqual(0.5)
		// The sun stands over the Tropic of Capricorn, 23.44° south: 10.4° from overhead in Sydney.
		expect(Math.abs(sun.height - 79.6)).toBeLessThanOrEqual(0.5)
	})

	it("keeps the midnight sun above the horizon, to the north, in Longyearbyen on a polar day", () => {
		const noon = solarNoon(
			{ year: 2026, month: 6, day: 21 },
			LONGYEARBYEN.longitude,
		)
		const midnight = new Date(noon.getTime() + HALF_A_DAY_IN_MS)

		const sun = sunPosition(
			midnight,
			LONGYEARBYEN.latitude,
			LONGYEARBYEN.longitude,
		)

		expect(azimuthGap(sun.azimuth, 0)).toBeLessThanOrEqual(1)
		// The declination, 23.44°, minus the distance from the pole, 11.78°.
		expect(Math.abs(sun.height - 11.7)).toBeLessThanOrEqual(0.5)
	})

	it("gives an azimuth from 0° up to, but not including, 360°", () => {
		for (let hour = 0; hour < 24; hour += 1) {
			const instant = new Date(Date.UTC(2026, 11, 21, hour))

			const { azimuth } = sunPosition(instant, PARIS.latitude, PARIS.longitude)

			expect(azimuth).toBeGreaterThanOrEqual(0)
			expect(azimuth).toBeLessThan(360)
		}
	})
})
