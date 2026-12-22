import { describe, expect, it } from "vitest"
import { REFERENCE_PLACES, TZDATA_VERSION } from "./reference-places"

describe("REFERENCE_PLACES", () => {
	it("places Europe/Paris in Paris, within 0.05°", () => {
		const paris = REFERENCE_PLACES["Europe/Paris"]

		expect(paris?.latitude).toBeCloseTo(48.86, 1)
		expect(paris?.longitude).toBeCloseTo(2.35, 1)
	})

	it("gives an alias the coordinates of its canonical zone", () => {
		expect(REFERENCE_PLACES["Europe/Jersey"]).toEqual(
			REFERENCE_PLACES["Europe/London"],
		)
		expect(REFERENCE_PLACES["Europe/London"]).toBeDefined()
	})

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
