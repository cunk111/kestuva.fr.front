import { describe, expect, it } from "vitest"
import { STARTING_VIEW } from "../view-angle"
import { cameraAim } from "./camera-aim"
import { frameIsland, VERTICAL_FIELD_OF_VIEW_DEGREES } from "./camera-framing"
import { ISLAND_RADIUS, outlineRadius, VOLCANO } from "./island-layout"

const DESKTOP = 16 / 9
const PHONE = 9 / 20

// Share of the screen's width and height covered by a circle of that radius, at that distance.
function coverage(radius: number, distance: number, aspect: number) {
	const halfHeight =
		distance * Math.tan((VERTICAL_FIELD_OF_VIEW_DEGREES * Math.PI) / 360)
	return { width: radius / (halfHeight * aspect), height: radius / halfHeight }
}

// Where a point of the scene lands on the screen when the view opens turned by an angle: from -1 to
// 1 across and from the bottom to the top, or outside the screen.
function onScreen(
	[x, y, z]: readonly [number, number, number],
	{ angle, away, aspect }: { angle: number; away: number; aspect: number },
) {
	const right = Math.cos(angle) * x - Math.sin(angle) * z
	const towardsViewer = Math.sin(angle) * x + Math.cos(angle) * z
	const ahead = Math.cos(STARTING_VIEW.height) * away - towardsViewer
	const up = y - Math.sin(STARTING_VIEW.height) * away
	const down = cameraAim(STARTING_VIEW.height)
	const depth = Math.cos(down) * ahead - Math.sin(down) * up
	const above = Math.sin(down) * ahead + Math.cos(down) * up
	const halfHeight = Math.tan((VERTICAL_FIELD_OF_VIEW_DEGREES * Math.PI) / 360)
	return {
		across: right / (depth * halfHeight * aspect),
		above: above / (depth * halfHeight),
	}
}

const ANGLES = Array.from(
	{ length: 72 },
	(_, step) => (step / 72) * 2 * Math.PI,
)

describe("frameIsland", () => {
	it("makes the island take up most of a phone's width, without cropping it (AC4.7)", () => {
		const { distance } = frameIsland({
			islandRadius: 5,
			topHeight: 0,
			aspect: PHONE,
		})

		const { width } = coverage(5, distance, PHONE)
		expect(width).toBeGreaterThan(0.8)
		expect(width).toBeLessThanOrEqual(1)
	})

	it("leaves sea and sky around the island on a wide screen", () => {
		const { distance } = frameIsland({
			islandRadius: 5,
			topHeight: 0,
			aspect: DESKTOP,
		})

		const { height } = coverage(5, distance, DESKTOP)
		expect(height).toBeGreaterThan(0.5)
		expect(height).toBeLessThan(0.9)
	})

	it("moves away in proportion to the size of the island (D14)", () => {
		const small = frameIsland({
			islandRadius: 5,
			topHeight: 0,
			aspect: DESKTOP,
		})
		const large = frameIsland({
			islandRadius: 10,
			topHeight: 0,
			aspect: DESKTOP,
		})

		expect(large.distance).toBeCloseTo(small.distance * 2)
	})

	it.each([DESKTOP, PHONE])(
		"tells how much of the screen's height the island covers, at %f",
		(aspect) => {
			const { distance, shareOfHeight } = frameIsland({
				islandRadius: 5,
				topHeight: 0,
				aspect,
			})

			expect(shareOfHeight).toBeCloseTo(coverage(5, distance, aspect).height)
		},
	)

	// The view opens at an angle that follows the sun, so every angle can be a starting view.
	it.each([
		{ screen: "a wide screen", aspect: DESKTOP },
		{ screen: "a phone", aspect: PHONE },
	])(
		"fits the whole outline and the top of the volcano in the starting view, on $screen (AC1.1)",
		({ aspect }) => {
			const { distance } = frameIsland({
				islandRadius: ISLAND_RADIUS,
				topHeight: VOLCANO.topHeight,
				aspect,
			})
			const outline = ANGLES.map((angle) => {
				const radius = outlineRadius(angle)
				return [Math.cos(angle) * radius, 0, Math.sin(angle) * radius] as const
			})
			const top = [VOLCANO.x, VOLCANO.topHeight, VOLCANO.z] as const

			for (const angle of ANGLES) {
				for (const point of [...outline, top]) {
					const { across, above } = onScreen(point, {
						angle,
						away: distance,
						aspect,
					})
					expect(Math.abs(across)).toBeLessThan(1)
					expect(Math.abs(above)).toBeLessThan(1)
				}
			}
		},
	)

	it("moves away from an island too high for the screen, so that its top is never cut off (plan 003, D5)", () => {
		const topHeight = 30
		const { distance } = frameIsland({
			islandRadius: 5,
			topHeight,
			aspect: DESKTOP,
		})

		for (const angle of ANGLES) {
			const { above } = onScreen([0, topHeight, 3], {
				angle,
				away: distance,
				aspect: DESKTOP,
			})
			expect(above).toBeLessThan(1)
		}
	})
})
