import { describe, expect, it } from "vitest"
import { REFERENCE_PLACES, TZDATA_VERSION } from "./reference-places"

describe("REFERENCE_PLACES", () => {
	it("places Europe/Paris in Paris, within 0.05°", () => {
		const paris = REFERENCE_PLACES["Europe/Paris"]

		expect(paris?.latitude).toBeCloseTo(48.86, 1)
		expect(paris?.longitude).toBeCloseTo(2.35, 1)
	})

	it("gives Asia/Calcutta, an alias absent from zone.tab and zone1970.tab, the coordinates of Asia/Kolkata", () => {
		expect(REFERENCE_PLACES["Asia/Calcutta"]).toEqual(
			REFERENCE_PLACES["Asia/Kolkata"],
		)
		expect(REFERENCE_PLACES["Asia/Kolkata"]).toBeDefined()
	})

	it.each([
		["Arctic/Longyearbyen", "Europe/Berlin", 78.0, 16.0],
		["Europe/Oslo", "Europe/Berlin", 59.92, 10.75],
		["Europe/Jersey", "Europe/London", 49.18, -2.11],
	])(
		"gives %s its own coordinates, not those of %s",
		(timeZone, other, latitude, longitude) => {
			const place = REFERENCE_PLACES[timeZone]

			expect(place).not.toEqual(REFERENCE_PLACES[other])
			expect(place?.latitude).toBeCloseTo(latitude, 1)
			expect(place?.longitude).toBeCloseTo(longitude, 1)
		},
	)

	it.each(["Etc/GMT+2", "UTC", "Etc/UTC"])(
		"has no reference place for %s, which is not a place",
		(timeZone) => {
			expect(REFERENCE_PLACES[timeZone]).toBeUndefined()
		},
	)

	it("records the tzdata version it was generated from", () => {
		expect(TZDATA_VERSION).toMatch(/^\d{4}[a-z]$/)
	})
})
