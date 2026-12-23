import { describe, expect, it } from "vitest"
import { frameIsland, VERTICAL_FIELD_OF_VIEW_DEGREES } from "./camera-framing"

const DESKTOP = 16 / 9
const PHONE = 9 / 20

// Share of the screen's width and height covered by a circle of that radius, at that distance.
function coverage(radius: number, distance: number, aspect: number) {
	const halfHeight =
		distance * Math.tan((VERTICAL_FIELD_OF_VIEW_DEGREES * Math.PI) / 360)
	return { width: radius / (halfHeight * aspect), height: radius / halfHeight }
}

describe("frameIsland", () => {
	it("makes the island take up most of a phone's width, without cropping it (AC4.7)", () => {
		const { distance } = frameIsland({ islandRadius: 5, aspect: PHONE })

		const { width } = coverage(5, distance, PHONE)
		expect(width).toBeGreaterThan(0.8)
		expect(width).toBeLessThanOrEqual(1)
	})

	it("leaves sea and sky around the island on a wide screen", () => {
		const { distance } = frameIsland({ islandRadius: 5, aspect: DESKTOP })

		const { height } = coverage(5, distance, DESKTOP)
		expect(height).toBeGreaterThan(0.5)
		expect(height).toBeLessThan(0.9)
	})

	it("moves away in proportion to the size of the island (D14)", () => {
		const small = frameIsland({ islandRadius: 5, aspect: DESKTOP })
		const large = frameIsland({ islandRadius: 10, aspect: DESKTOP })

		expect(large.distance).toBeCloseTo(small.distance * 2)
	})

	it.each([DESKTOP, PHONE])(
		"tells how much of the screen's height the island covers, at %f",
		(aspect) => {
			const { distance, shareOfHeight } = frameIsland({
				islandRadius: 5,
				aspect,
			})

			expect(shareOfHeight).toBeCloseTo(coverage(5, distance, aspect).height)
		},
	)
})
