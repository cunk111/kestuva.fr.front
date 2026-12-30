import { describe, expect, it } from "vitest"
import { portholeLayout } from "./porthole-layout"

const COMPUTERS = [
	[1920, 1080],
	[1440, 900],
	[1280, 720],
	[1024, 768],
	// A phone lying down.
	[844, 390],
	[700, 390],
] as const

const PHONES = [
	[820, 1180],
	[768, 768],
	[390, 844],
	[375, 667],
	[320, 568],
] as const

// The close button: 44 pixels wide, 16 from the top right corner.
function distanceToCloseButton(width: number, x: number, y: number) {
	const across = Math.max(width - 60 - x, x - (width - 16), 0)
	const down = Math.max(16 - y, y - 60, 0)
	return Math.hypot(across, down)
}

describe("portholeLayout", () => {
	it.each([...COMPUTERS, ...PHONES])(
		"keeps the Porthole and the form on the screen at %i x %i, and the close button free",
		(width, height) => {
			const { centreX, centreY, diameter, formLeft, formTop, formWidth } =
				portholeLayout(width, height)
			const radius = diameter / 2

			expect(diameter).toBeGreaterThanOrEqual(120)
			expect(centreX - radius).toBeGreaterThanOrEqual(0)
			expect(centreX + radius).toBeLessThanOrEqual(width)
			expect(centreY - radius).toBeGreaterThanOrEqual(0)
			expect(centreY + radius).toBeLessThanOrEqual(height)
			expect(formLeft).toBeGreaterThanOrEqual(24)
			expect(formLeft + formWidth).toBeLessThanOrEqual(width - 24)
			expect(height - formTop).toBeGreaterThanOrEqual(300)
			expect(
				distanceToCloseButton(width, centreX, centreY),
			).toBeGreaterThanOrEqual(radius)
		},
	)

	it.each(COMPUTERS)(
		"puts the form beside the Porthole at %i x %i (AC2.4)",
		(width, height) => {
			const { isStacked, centreX, diameter, formLeft, formWidth } =
				portholeLayout(width, height)

			expect(isStacked).toBe(false)
			expect(centreX - diameter / 2).toBeGreaterThan(formLeft + formWidth)
		},
	)

	it.each(PHONES)(
		"puts the form under the Porthole at %i x %i (AC2.4)",
		(width, height) => {
			const { isStacked, centreX, centreY, diameter, formTop } = portholeLayout(
				width,
				height,
			)

			expect(isStacked).toBe(true)
			expect(centreX).toBe(width / 2)
			expect(formTop).toBeGreaterThan(centreY + diameter / 2)
		},
	)

	// The first is a window of 1280 x 1024 enlarged by 400 %, which WCAG asks for (1.4.10).
	it.each([
		[320, 256],
		[667, 375],
	])("leaves the whole screen to the form at %i x %i", (width, height) => {
		const { diameter, formTop } = portholeLayout(width, height)

		expect(diameter).toBe(0)
		// Below the close button.
		expect(formTop).toBeGreaterThanOrEqual(60)
		expect(formTop).toBeLessThan(80)
	})

	it.each([...COMPUTERS, ...PHONES])(
		"knows how large the Porthole must be to hold the whole screen at %i x %i (spec 009, AC1.7)",
		(width, height) => {
			const { centreX, centreY, reach } = portholeLayout(width, height)
			const corners = [0, width].flatMap((x) =>
				[0, height].map((y) => Math.hypot(x - centreX, y - centreY)),
			)

			expect((reach ?? 0) / 2).toBeCloseTo(Math.max(...corners))
		},
	)
})
