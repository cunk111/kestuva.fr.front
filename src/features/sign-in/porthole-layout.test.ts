import { describe, expect, it } from "vitest"
import { portholeLayout } from "./porthole-layout"

describe("portholeLayout", () => {
	it.each([
		[1440, 900],
		[1920, 1080],
		[1280, 720],
		[1024, 768],
		[844, 390],
	])("puts the form beside the porthole at %i x %i", (width, height) => {
		const layout = portholeLayout(width, height)
		const radius = layout.diameter / 2

		expect(layout.isStacked).toBe(false)
		expect(layout.centreX - radius).toBeGreaterThan(
			layout.formLeft + layout.formWidth,
		)
		expect(layout.centreX + radius).toBeLessThanOrEqual(width)
		expect(layout.centreY - radius).toBeGreaterThanOrEqual(0)
		expect(layout.centreY + radius).toBeLessThanOrEqual(height)
	})

	it.each([
		[390, 844],
		[375, 667],
		[820, 1180],
	])("puts the form under the porthole at %i x %i", (width, height) => {
		const layout = portholeLayout(width, height)

		expect(layout.isStacked).toBe(true)
		expect(layout.centreX).toBe(width / 2)
		expect(layout.formTop).toBeGreaterThan(layout.centreY + layout.diameter / 2)
		expect(layout.formLeft + layout.formWidth).toBeLessThanOrEqual(width)
	})
})
