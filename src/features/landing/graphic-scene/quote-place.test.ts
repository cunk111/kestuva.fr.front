import {
	BufferGeometry,
	DoubleSide,
	Mesh,
	MeshBasicMaterial,
	PerspectiveCamera,
	Raycaster,
	Vector2,
	Vector3,
} from "three"
import { describe, expect, it } from "vitest"
import { WIDE_SCREEN_SETTINGS } from "../quote/quote-settings"
import { STARTING_HEIGHT } from "../view-angle"
import { cameraAim } from "./camera-aim"
import { frameIsland, VERTICAL_FIELD_OF_VIEW_DEGREES } from "./camera-framing"
import { ISLAND_RADIUS, VOLCANO } from "./island-layout"
import { quotePlace } from "./quote-place"
import { buildVolcanoFacets } from "./volcano-shape"

const DEGREE = Math.PI / 180
// How high the three lines are, as a share of their width.
const TALLNESS = 0.605
// Only the J of the signature goes down to their lower edge, before this share of the width. The last
// letters of the signature stand on its baseline, this much higher, as a share of the width too.
const END_OF_J = 0.7
const BASELINE = 0.0164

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

// Where points of the words are on the screen, from -1 to 1 in both directions. The points are shares of
// the width and of the height of the words, from their middle, from -1 to 1 too.
function onScreen(
	startingAngle: number,
	camera: PerspectiveCamera,
	points: readonly (readonly [number, number])[],
) {
	const { position, turn, width } = quotePlace(
		startingAngle,
		WIDE_SCREEN_SETTINGS,
		camera.aspect,
	)
	return points.map(([right, up]) =>
		new Vector3((right * width) / 2, (up * width * TALLNESS) / 2, 0)
			.applyAxisAngle(new Vector3(0, 1, 0), turn)
			.add(new Vector3(...position))
			.project(camera),
	)
}

// Top left, top right, bottom left, bottom right.
const cornersOnScreen = (startingAngle: number, camera: PerspectiveCamera) =>
	onScreen(startingAngle, camera, [
		[-1, 1],
		[1, 1],
		[-1, -1],
		[1, -1],
	])

// All around the island: the starting view follows the sun.
const STARTING_ANGLES = Array.from(
	{ length: 24 },
	(_, index) => index * 15 * DEGREE,
)

const SHARES = Array.from({ length: 101 }, (_, index) => index / 100)
const LAST_LETTERS = -1 + (2 * BASELINE) / TALLNESS
// The volcano is below the words and on their right: it would cover these edges first.
const LOWER_AND_RIGHT_EDGES = SHARES.flatMap((share): [number, number][] => [
	[2 * share - 1, share < END_OF_J ? -1 : LAST_LETTERS],
	[1, LAST_LETTERS + share * (1 - LAST_LETTERS)],
])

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

	it("keeps the words clear of the volcano, which hides none of them in any starting view (spec 005, AC1.1)", () => {
		const volcano = new Mesh(
			new BufferGeometry().setFromPoints(
				buildVolcanoFacets()
					.flat()
					.map(({ x, y, z }) => new Vector3(x, y, z)),
			),
			new MeshBasicMaterial({ side: DoubleSide }),
		)
		volcano.position.set(VOLCANO.x, 0, VOLCANO.z)
		volcano.updateMatrixWorld()
		for (const angle of STARTING_ANGLES) {
			const camera = startingCamera(angle, 16 / 9)
			const sight = new Raycaster()
			for (const { x, y } of onScreen(angle, camera, LOWER_AND_RIGHT_EDGES)) {
				sight.setFromCamera(new Vector2(x, y), camera)
				expect(sight.intersectObject(volcano)).toHaveLength(0)
			}
		}
	})

	it("keeps the words as large on the screen at any distance (plan 005, D5)", () => {
		const camera = startingCamera(0, 16 / 9)
		const widthOnScreen = (distance: number) => {
			const { position, width } = quotePlace(
				0,
				{ size: 100, distance, moveX: 0, moveY: 0 },
				16 / 9,
			)
			const [left, right] = [-1, 1].map((side) =>
				new Vector3(...position)
					.add(new Vector3((side * width) / 2, 0, 0))
					.project(camera),
			)
			return (right?.x ?? 0) - (left?.x ?? 0)
		}
		expect(widthOnScreen(14)).toBeCloseTo(widthOnScreen(170), 6)
		expect(widthOnScreen(0)).toBeCloseTo(widthOnScreen(170), 6)
	})

	it("moves the words to the right and up, and changes their size, as the panel of settings asks (plan 005, D5)", () => {
		const start = { size: 100, distance: 14, moveX: 0, moveY: 0 }
		const { position, width } = quotePlace(0, start, 16 / 9)
		const moved = quotePlace(
			0,
			{ ...start, size: 150, moveX: 3, moveY: -2 },
			16 / 9,
		)
		expect(moved.position[0] - position[0]).toBeCloseTo(3, 6)
		expect(moved.position[1] - position[1]).toBeCloseTo(-2, 6)
		expect(moved.position[2]).toBeCloseTo(-14, 6)
		expect(moved.width / width).toBeCloseTo(1.5, 6)
	})
})
