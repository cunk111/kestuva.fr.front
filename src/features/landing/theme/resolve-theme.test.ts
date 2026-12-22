import { describe, expect, it } from "vitest"
import { resolveTheme } from "./resolve-theme"

// Instants are written in UTC, with the local time they stand for. Sunset and end of dusk come from
// api.sunrise-sunset.org (formatted=0), fetched on 2026-12-23, the source used in T5 and T13, and
// every instant below is at least 15 minutes away from them, except where a comment says otherwise.
describe("resolveTheme", () => {
	it("returns Day at noon in Paris on 2026-06-21", () => {
		// 12:00 in Paris (UTC+2).
		expect(resolveTheme(new Date("2026-06-21T10:00:00Z"), "Europe/Paris")).toBe(
			"Day",
		)
	})

	it("returns Dusk 15 minutes after sunset in Paris", () => {
		// Sunset 21:57:54 local; dusk ends 22:40:28 local.
		expect(resolveTheme(new Date("2026-06-21T20:13:00Z"), "Europe/Paris")).toBe(
			"Dusk",
		)
	})

	it("returns Night at 23:30 in Paris", () => {
		expect(resolveTheme(new Date("2026-06-21T21:30:00Z"), "Europe/Paris")).toBe(
			"Night",
		)
	})

	it("returns Night before sunrise in Paris", () => {
		// 04:00 local; sunrise 05:46 local.
		expect(resolveTheme(new Date("2026-06-21T02:00:00Z"), "Europe/Paris")).toBe(
			"Night",
		)
	})

	it("returns Dusk at 01:30 in Atlantic/Reykjavik in June, when dusk lasts until sunrise", () => {
		// UTC+0. The sun set at 00:03 and never goes 6° below the horizon.
		expect(
			resolveTheme(new Date("2026-06-21T01:30:00Z"), "Atlantic/Reykjavik"),
		).toBe("Dusk")
	})

	it("returns Day just after midnight in Atlantic/Reykjavik in June, before the previous date's sunset", () => {
		// 00:01 on 2026-06-22 (UTC+0). The sunset of 2026-06-21 falls at 00:04:15, 3 minutes later: the
		// tightest margin of this file, still far above the few seconds sunTimes is off by.
		expect(
			resolveTheme(new Date("2026-06-22T00:01:00Z"), "Atlantic/Reykjavik"),
		).toBe("Day")
	})

	it("returns Dusk at 00:20 in Europe/Helsinki in June, from the sunset of the previous date", () => {
		// 00:20 on 2026-06-21 (UTC+3). Sunset of 2026-06-20 at 22:49 local, dusk ends at 00:41 local.
		expect(
			resolveTheme(new Date("2026-06-20T21:20:00Z"), "Europe/Helsinki"),
		).toBe("Dusk")
	})

	it.each([
		["an undefined time zone", undefined],
		["UTC", "UTC"],
		["Etc/GMT+2", "Etc/GMT+2"],
	])("returns Day for %s, which has no reference place", (_name, timeZone) => {
		expect(resolveTheme(new Date("2026-06-21T22:00:00Z"), timeZone)).toBe("Day")
	})

	it("returns Day for a polar night at Arctic/Longyearbyen", () => {
		// 22:00 on 2026-12-21 (UTC+1): dark, but AC2.4 gives Day.
		expect(
			resolveTheme(new Date("2026-12-21T21:00:00Z"), "Arctic/Longyearbyen"),
		).toBe("Day")
	})

	it("returns Night before the first sunrise after a polar night at Arctic/Longyearbyen", () => {
		// 08:00 on 2026-02-15 (UTC+1). 2026-02-14 is the last day of polar night; on 2026-02-15 the sun
		// rises at 11:21 local.
		expect(
			resolveTheme(new Date("2026-02-15T07:00:00Z"), "Arctic/Longyearbyen"),
		).toBe("Night")
	})

	it("uses the local date: 05:00 in Tokyo on 2026-06-21 is still 2026-06-20 in UTC", () => {
		// Sunrise 04:25 local. With the UTC date, this instant would fall after the sunset of 2026-06-20.
		expect(resolveTheme(new Date("2026-06-20T20:00:00Z"), "Asia/Tokyo")).toBe(
			"Day",
		)
	})

	it("uses the local date: 20:20 in Los Angeles on 2026-06-21 is already 2026-06-22 in UTC", () => {
		// Sunset 20:07 local, dusk ends 20:36 local. With the UTC date, this would still be Day.
		expect(
			resolveTheme(new Date("2026-06-22T03:20:00Z"), "America/Los_Angeles"),
		).toBe("Dusk")
	})
})
