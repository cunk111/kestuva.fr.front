import { PerspectiveCamera, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { QUOTE_WIDTH } from "../quote/quote-settings"
import { STARTING_HEIGHT } from "../view-angle"
import { cameraAim } from "./camera-aim"
import { frameIsland, VERTICAL_FIELD_OF_VIEW_DEGREES } from "./camera-framing"
import { ISLAND_RADIUS, VOLCANO } from "./island-layout"
import { quotePlace } from "./quote-place"
import { buildVolcanoFacets } from "./volcano-shape"

const DEGREE = Math.PI / 180
// The three lines are about half as high as they are wide.
const QUOTE_TALLNESS = QUOTE_WIDTH / 2

// The camera of the starting view, as TurningCamera places it.
function startingCamera(startingAngle: number, aspect: number) {
	const camera = new PerspectiveCamera(
		VERTICAL_FIELD_OF_VIEW_DEGREES,
		aspect,
		0.5,
		1000,
	)
	const { distance } = frameIsland({
		islandRadius: ISLAND_RADIUS,
		topHeight: VOLCANO.topHeight,
		aspect,
	})
	const height = Math.sin(STARTING_HEIGHT) * distance
	const away = Math.cos(STARTING_HEIGHT) * distance
	camera.position.set(
		Math.sin(startingAngle) * away,
		height,
		Math.cos(startingAngle) * away,
	)
	camera.lookAt(0, height - Math.tan(cameraAim(STARTING_HEIGHT)) * away, 0)
	camera.updateMatrixWorld()
	return camera
}

// On the screen, from -1 to 1 in both directions: top left, top right, bottom left, bottom right.
function cornersOnScreen(startingAngle: number, camera: PerspectiveCamera) {
	const { position, turn } = quotePlace(startingAngle)
	return [
		[-1, 1],
		[1, 1],
		[-1, -1],
		[1, -1],
	].map(([right = 0, up = 0]) =>
		new Vector3((right * QUOTE_WIDTH) / 2, (up * QUOTE_TALLNESS) / 2, 0)
			.applyAxisAngle(new Vector3(0, 1, 0), turn)
			.add(new Vector3(...position))
			.project(camera),
	)
}

// All around the island: the starting view follows the sun.
const STARTING_ANGLES = Array.from(
	{ length: 24 },
	(_, index) => index * 15 * DEGREE,
)

describe("quotePlace", () => {
	it.each([
		{ screen: "a nearly square window", aspect: 1.01 },
		{ screen: "a tablet on its side", aspect: 4 / 3 },
		{ screen: "a laptop", aspect: 16 / 10 },
		{ screen: "a computer", aspect: 16 / 9 },
		{ screen: "a phone on its side", aspect: 844 / 390 },
		{ screen: "a very wide screen", aspect: 32 / 9 },
	])(
		"keeps the words whole on $screen, in any starting view (spec 005, AC1.1)",
		({ aspect }) => {
			for (const angle of STARTING_ANGLES) {
				for (const { x, y } of cornersOnScreen(
					angle,
					startingCamera(angle, aspect),
				)) {
					expect(Math.abs(x)).toBeLessThan(1)
					expect(Math.abs(y)).toBeLessThan(1)
				}
			}
		},
	)

	it("keeps the words upright and straight in any starting view, on the left (spec 005, AC1.1)", () => {
		for (const angle of STARTING_ANGLES) {
			const [topLeft, topRight, bottomLeft, bottomRight] = cornersOnScreen(
				angle,
				startingCamera(angle, 16 / 9),
			)
			expect(topLeft?.y).toBeCloseTo(topRight?.y ?? Number.NaN, 6)
			expect(bottomLeft?.y).toBeCloseTo(bottomRight?.y ?? Number.NaN, 6)
			expect(topLeft?.x).toBeLessThan(topRight?.x ?? Number.NaN)
			expect((bottomLeft?.x ?? 0) + (bottomRight?.x ?? 0)).toBeLessThan(0)
		}
	})

	it("keeps the words above the volcano, which hides none of them in any starting view (spec 005, AC1.1)", () => {
		const volcano = buildVolcanoFacets()
			.flat()
			.map(({ x, y, z }) => new Vector3(VOLCANO.x + x, y, VOLCANO.z + z))
		for (const angle of STARTING_ANGLES) {
			const camera = startingCamera(angle, 16 / 9)
			const top = Math.max(
				...volcano.map((point) => point.clone().project(camera).y),
			)
			const bottom = Math.min(
				...cornersOnScreen(angle, camera).map(({ y }) => y),
			)
			expect(bottom).toBeGreaterThan(top)
		}
	})

	it("follows the place chosen in the panel of settings (plan 005, D5)", () => {
		const { position } = quotePlace(0, { behind: 20, toTheLeft: 5, height: 9 })
		const [x, y, z] = position
		expect(x).toBeCloseTo(-5, 6)
		expect(y).toBeCloseTo(9, 6)
		expect(z).toBeCloseTo(-20, 6)
	})
})
