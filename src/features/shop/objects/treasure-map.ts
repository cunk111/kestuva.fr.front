import { BoxGeometry, type BufferGeometry, CylinderGeometry } from "three"
import {
	assemble,
	createRandom,
	paint,
	type Random,
} from "@/features/low-poly/low-poly"
import { drawBackOfTheMap } from "./back-of-the-map"
import { cutOut, fromTriangles, type Point, type Point3, quad } from "./shapes"

const PAPER = "#ead7a4"
const BACK = "#cfb37a"
const ROLL = "#dcc48c"
const LAND = "#8fb56a"
const SEA = "#7fb9bd"
const INK = "#b3261f"
const DARK_INK = "#6b4427"

const LEFT = -1.05
const RIGHT = 1.15
const BOTTOM = -0.75
const TOP = 0.75
const THICKNESS = 0.04

// The top edge, from left to right: it drops where the corner was torn off, with the cross on it.
const TOP_EDGE: readonly Point[] = [
	[LEFT, TOP],
	[-0.7, 0.72],
	[-0.35, TOP],
	[0, 0.73],
	[0.3, TOP],
	[0.42, 0.52],
	[0.58, 0.5],
	[0.68, 0.27],
	[0.86, 0.25],
	[0.95, 0.04],
	[RIGHT, 0.02],
]
const ROWS = 4

// It has been rolled up for so long that it does not lie flat any more.
const bend = (x: number) => 0.16 * Math.cos((x - 0.2) * 1.9) - 0.1

type Column = readonly [x: number, bottom: number, top: number]

// A surface made of columns, side by side, that follows the bend of the sheet.
function surface(columns: readonly Column[], z: number) {
	const corner = ([x, bottom, top]: Column, row: number): Point3 => [
		x,
		bottom + ((top - bottom) * row) / ROWS,
		bend(x) + z,
	]
	return fromTriangles(
		columns.slice(1).flatMap((right, index) => {
			const left = columns[index] ?? right
			return Array.from({ length: ROWS }, (_, row) =>
				quad(
					corner(left, row),
					corner(right, row),
					corner(right, row + 1),
					corner(left, row + 1),
				),
			).flat()
		}),
	)
}

const SHEET = TOP_EDGE.map(([x, top]): Column => [x, BOTTOM, top])

// The edge of the sheet all around, between its two sides.
function edge() {
	const outline: readonly Point[] = [
		...TOP_EDGE,
		...TOP_EDGE.map(([x]): Point => [x, BOTTOM]).reverse(),
	]
	return fromTriangles(
		outline.flatMap(([x, y], index) => {
			const [nextX, nextY] = outline[(index + 1) % outline.length] ?? [x, y]
			return quad(
				[x, y, bend(x)],
				[nextX, nextY, bend(nextX)],
				[nextX, nextY, bend(nextX) + THICKNESS],
				[x, y, bend(x) + THICKNESS],
			)
		}),
	)
}

function followBend(geometry: BufferGeometry, z: number) {
	const position = geometry.getAttribute("position")
	for (let index = 0; index < position.count; index += 1) {
		position.setZ(index, position.getZ(index) + bend(position.getX(index)) + z)
	}
	return geometry
}

// Lays a flat drawing on the sheet.
function drawnOn(geometry: BufferGeometry, x = 0, y = 0) {
	return followBend(geometry.translate(x, y, 0), THICKNESS)
}

const ISLAND: readonly Column[] = [
	[-0.78, -0.02, 0.06],
	[-0.64, -0.3, 0.26],
	[-0.44, -0.42, 0.36],
	[-0.2, -0.36, 0.28],
	[0.04, -0.4, 0.38],
	[0.28, -0.5, 0.3],
	[0.5, -0.4, 0.14],
	[0.68, -0.24, 0.02],
	[0.76, -0.12, -0.06],
]
// The way to the treasure, which goes on past the torn edge.
const WAY: readonly Point3[] = [
	[-0.55, -0.12, 0.5],
	[-0.38, -0.24, -0.3],
	[-0.18, -0.24, 0.3],
	[-0.02, -0.1, 0.8],
	[0.14, 0.03, 0.4],
	[0.33, 0.05, 0],
	[0.5, 0.14, 0.9],
	[0.6, 0.28, 1],
]

function drawing(random: Random) {
	const wave = (x: number, y: number) =>
		[-1, 1].map((slope) =>
			paint(
				drawnOn(
					new BoxGeometry(0.13, 0.035, 0.03).rotateZ(slope * 0.5),
					x + slope * -0.055,
					y,
				),
				SEA,
				{ random },
			),
		)
	const mountain = (x: number, y: number) =>
		paint(
			drawnOn(
				cutOut(
					[
						[-0.12, 0],
						[0.12, 0],
						[0, 0.2],
					],
					0.07,
				),
				x,
				y,
			),
			DARK_INK,
			{ random },
		)
	return [
		paint(surface(ISLAND, THICKNESS + 0.012), LAND, { random, face: 0.02 }),
		mountain(-0.32, 0.04),
		mountain(-0.14, 0.02),
		...WAY.map(([x, y, angle]) =>
			paint(
				drawnOn(
					new BoxGeometry(0.12, 0.05, 0.03)
						.rotateZ(angle)
						.translate(0, 0, 0.018),
					x,
					y,
				),
				INK,
				{ random },
			),
		),
		...wave(-0.62, 0.56),
		...wave(0.02, 0.56),
		...wave(0.92, -0.14),
		...wave(0.92, -0.58),
	]
}

export function buildTreasureMap() {
	const random = createRandom(19)
	const roll = new CylinderGeometry(0.13, 0.13, TOP - BOTTOM + 0.06, 8)
	// Seen from its two ends, the roll is hollow.
	const ends = [TOP, BOTTOM].map((y) =>
		new CylinderGeometry(0.07, 0.07, 0.08, 6).translate(0, y, 0),
	)
	const place = (geometry: BufferGeometry) =>
		geometry.translate(LEFT - 0.04, 0, bend(LEFT) + 0.1)
	return assemble([
		paint(surface(SHEET, THICKNESS), PAPER, { random, face: 0.012 }),
		paint(surface(SHEET, 0), BACK, { random, face: 0.012 }),
		paint(edge(), BACK, { random }),
		paint(place(roll), ROLL, { random, face: 0.015 }),
		...ends.map((end) => paint(place(end), DARK_INK, { random })),
		...drawing(random),
		...drawBackOfTheMap(random).map((part) =>
			followBend(part.rotateY(Math.PI), 0),
		),
	])
}
