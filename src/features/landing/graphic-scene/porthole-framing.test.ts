import { PerspectiveCamera, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { portholeLayout } from "@/features/sign-in/porthole-layout"
import { STARTING_HEIGHT } from "../view-angle"
import { cameraAim } from "./camera-aim"
import { frameIsland, VERTICAL_FIELD_OF_VIEW_DEGREES } from "./camera-framing"
import { ISLAND_RADIUS, VOLCANO } from "./island-layout"
import { frameInPorthole } from "./porthole-framing"

describe("frameInPorthole", () => {
	it.each([
		[1440, 900],
		[1024, 768],
		[390, 844],
	])(
		"brings the island behind the centre of the ring at %i x %i",
		(width, height) => {
			const layout = portholeLayout(width, height)
			const { distance } = frameIsland({
				islandRadius: ISLAND_RADIUS,
				topHeight: VOLCANO.topHeight,
				aspect: width / height,
			})
			const { zoom, x, y } = frameInPorthole(
				layout,
				{ width, height, distance },
				1,
			)

			// The same camera as TurningCamera at the angle 0.
			const camera = new PerspectiveCamera(VERTICAL_FIELD_OF_VIEW_DEGREES)
			const up = Math.sin(STARTING_HEIGHT) * distance
			const away = Math.cos(STARTING_HEIGHT) * distance
			camera.position.set(0, up, away)
			camera.lookAt(0, up - Math.tan(cameraAim(STARTING_HEIGHT)) * away, 0)
			camera.zoom = zoom
			camera.setViewOffset(width, height, -x, -y, width, height)
			camera.updateMatrixWorld()
			const point = new Vector3(0, 2.6, 0).project(camera)

			expect(((point.x + 1) / 2) * width).toBeCloseTo(layout.centreX, 1)
			expect(((1 - point.y) / 2) * height).toBeCloseTo(layout.centreY, 1)
		},
	)

	it.each([
		[1440, 900],
		[390, 844],
	])("shows nearly the whole island at %i x %i (AC2.3)", (width, height) => {
		const layout = portholeLayout(width, height)
		const { distance, shareOfHeight } = frameIsland({
			islandRadius: ISLAND_RADIUS,
			topHeight: VOLCANO.topHeight,
			aspect: width / height,
		})

		const { zoom } = frameInPorthole(layout, { width, height, distance }, 1)

		const islandWidth = shareOfHeight * height * zoom
		expect(islandWidth / layout.diameter).toBeGreaterThan(0.85)
		expect(islandWidth / layout.diameter).toBeLessThan(1.1)
	})

	it("leaves the picture alone away from the Porthole", () => {
		const { zoom, x, y } = frameInPorthole(
			portholeLayout(1440, 900),
			{ width: 1440, height: 900, distance: 36 },
			0,
		)

		expect(zoom).toBe(1)
		expect(x).toBeCloseTo(0)
		expect(y).toBeCloseTo(0)
	})
})
