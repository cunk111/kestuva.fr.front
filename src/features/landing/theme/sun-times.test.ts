import { describe, expect, it } from "vitest"
import { type SunTimes, sunTimes } from "./sun-times"

const TWO_MINUTES_IN_MS = 2 * 60 * 1000

function expectSunriseAndSunset(
	times: SunTimes,
	expected: { sunrise: string; sunset: string },
) {
	expect(times.kind).toBe("sunrise-and-sunset")
	if (times.kind !== "sunrise-and-sunset") {
		return
	}
	expect(
		Math.abs(times.sunrise.getTime() - Date.parse(expected.sunrise)),
	).toBeLessThanOrEqual(TWO_MINUTES_IN_MS)
	expect(
		Math.abs(times.sunset.getTime() - Date.parse(expected.sunset)),
	).toBeLessThanOrEqual(TWO_MINUTES_IN_MS)
}

// Reference values: api.sunrise-sunset.org (formatted=0), fetched on 2026-12-22. Like the NOAA
// Solar Calculator, it uses the standard -0.833° altitude for sunrise and sunset.
describe("sunTimes", () => {
	it("gives sunrise and sunset in Paris on 2026-06-21, within 2 minutes", () => {
		expectSunriseAndSunset(
			sunTimes({ year: 2026, month: 6, day: 21 }, 48.8566, 2.3522),
			{ sunrise: "2026-06-21T03:46:55Z", sunset: "2026-06-21T19:57:54Z" },
		)
	})

	it("works in the southern hemisphere: Sydney on 2026-12-21", () => {
		expectSunriseAndSunset(
			sunTimes({ year: 2026, month: 12, day: 21 }, -33.8688, 151.2093),
			{ sunrise: "2026-12-20T18:40:40Z", sunset: "2026-12-21T09:05:22Z" },
		)
	})

	it("returns UTC instants: in Tokyo, the local sunrise of 2026-06-21 is still 2026-06-20 in UTC", () => {
		expectSunriseAndSunset(
			sunTimes({ year: 2026, month: 6, day: 21 }, 35.6762, 139.6503),
			{ sunrise: "2026-06-20T19:25:49Z", sunset: "2026-06-21T10:00:27Z" },
		)
	})

	it("gives about 12 hours of day at the equator on the equinox", () => {
		expectSunriseAndSunset(sunTimes({ year: 2026, month: 3, day: 20 }, 0, 0), {
			sunrise: "2026-03-20T06:04:03Z",
			sunset: "2026-03-20T18:10:51Z",
		})
	})

	it("reports a polar day in Longyearbyen on 2026-06-21", () => {
		expect(
			sunTimes({ year: 2026, month: 6, day: 21 }, 78.2232, 15.6267),
		).toEqual({ kind: "polar-day" })
	})

	it("reports a polar night in Longyearbyen on 2026-12-21", () => {
		expect(
			sunTimes({ year: 2026, month: 12, day: 21 }, 78.2232, 15.6267),
		).toEqual({ kind: "polar-night" })
	})

	it("reports a polar day in Antarctica on 2026-12-21", () => {
		expect(
			sunTimes({ year: 2026, month: 12, day: 21 }, -72.0114, 2.535),
		).toEqual({ kind: "polar-day" })
	})
})

// Reference values: civil_twilight_end from api.sunrise-sunset.org (formatted=0), fetched on
// 2026-12-22, the same source as above.
describe("sunTimes, end of dusk", () => {
	function endOfDusk(times: SunTimes) {
		return times.kind === "sunrise-and-sunset" ? times.endOfDusk : undefined
	}

	it.each([
		[
			"Paris on 2026-06-21",
			{ year: 2026, month: 6, day: 21 },
			48.8566,
			2.3522,
			"2026-06-21T20:40:28Z",
		],
		[
			"Sydney on 2026-12-21",
			{ year: 2026, month: 12, day: 21 },
			-33.8688,
			151.2093,
			"2026-12-21T09:34:24Z",
		],
		[
			"Reykjavik on 2026-12-21",
			{ year: 2026, month: 12, day: 21 },
			64.1466,
			-21.9426,
			"2026-12-21T16:48:41Z",
		],
	])(
		"gives the end of dusk in %s, within 2 minutes",
		(_place, date, latitude, longitude, expected) => {
			const end = endOfDusk(sunTimes(date, latitude, longitude))

			expect(end?.kind).toBe("ends")
			if (end?.kind !== "ends") {
				return
			}
			expect(
				Math.abs(end.at.getTime() - Date.parse(expected)),
			).toBeLessThanOrEqual(TWO_MINUTES_IN_MS)
		},
	)

	it("says dusk lasts until sunrise in Reykjavik on 2026-06-21, when the sun never goes 6° below the horizon", () => {
		expect(
			endOfDusk(sunTimes({ year: 2026, month: 6, day: 21 }, 64.1466, -21.9426)),
		).toEqual({ kind: "lasts-until-sunrise" })
	})
})
