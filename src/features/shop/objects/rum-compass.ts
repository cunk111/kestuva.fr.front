import {
	BoxGeometry,
	type BufferGeometry,
	ConeGeometry,
	CylinderGeometry,
	TorusGeometry,
} from "three"
import {
	assemble,
	createRandom,
	paint,
	type Random,
} from "@/features/low-poly/low-poly"
import { type Point, turned } from "./shapes"

const BRASS = "#dba63c"
const DARK_BRASS = "#b98525"
const DIAL = "#f6efd8"
const INK = "#6b4427"
const RED = "#cf2f27"
const STEEL = "#93a3ab"
const GLASS = "#7a3d1d"
const CORK = "#d8b27a"

const SIDES = 14

// Its case, from the middle of its back to the rim, then down to the dial.
const CASE: readonly Point[] = [
	[0, -0.2],
	[0.62, -0.2],
	[0.9, -0.06],
	[0.98, 0.1],
	[0.98, 0.2],
	[0.86, 0.2],
	[0.84, 0.06],
]
const DIAL_HEIGHT = 0.07

const BOTTLE_LENGTH = 0.52
const BOTTLE: readonly Point[] = [
	[0, 0],
	[0.14, 0],
	[0.16, 0.05],
	[0.15, 0.25],
	[0.06, 0.36],
	[0.06, BOTTLE_LENGTH],
	[0, BOTTLE_LENGTH],
]
// Where the rum is, clockwise from the top of the dial. Not the north.
const RUM = 0.9
const RUM_DISTANCE = 0.56

function dial(random: Random) {
	const face = new CylinderGeometry(0.85, 0.85, 0.02, SIDES)
	const marks = Array.from({ length: 8 }, (_, index) => {
		const isMain = index % 2 === 0
		return new BoxGeometry(isMain ? 0.07 : 0.04, 0.03, isMain ? 0.17 : 0.09)
			.translate(0, DIAL_HEIGHT + 0.02, -0.7)
			.rotateY((index * Math.PI) / 4)
	})
	return [
		paint(face.translate(0, DIAL_HEIGHT, 0), DIAL, { random, face: 0.008 }),
		...marks.map((mark) => paint(mark, INK, { random })),
	]
}

function needle(random: Random) {
	// Flat, and longer on the side that points.
	const half = (length: number, color: string, direction: 1 | -1) =>
		paint(
			new ConeGeometry(0.1, length, 4)
				.rotateX((direction * Math.PI) / 2)
				.scale(1, 0.5, 1)
				.translate(0, DIAL_HEIGHT + 0.1, (direction * length) / 2)
				.rotateY(-RUM),
			color,
			{ random, face: 0.02 },
		)
	const pin = new CylinderGeometry(0.06, 0.08, 0.14, 6)
	return [
		half(0.36, RED, -1),
		half(0.34, STEEL, 1),
		paint(pin.translate(0, DIAL_HEIGHT + 0.08, 0), DARK_BRASS, { random }),
	]
}

// Lies on the dial, its neck towards the top, so that it is seen from the side.
function rum(random: Random) {
	const lay = (geometry: BufferGeometry) =>
		geometry
			.rotateX(-Math.PI / 2)
			.translate(
				Math.sin(RUM) * RUM_DISTANCE,
				DIAL_HEIGHT + 0.12,
				-Math.cos(RUM) * RUM_DISTANCE + BOTTLE_LENGTH / 2,
			)
	const cork = new CylinderGeometry(0.05, 0.04, 0.09, 6)
	return [
		paint(lay(turned(BOTTLE, 7)), GLASS, { random, face: 0.03 }),
		paint(lay(cork.translate(0, BOTTLE_LENGTH + 0.03, 0)), CORK, { random }),
	]
}

export function buildRumCompass() {
	const random = createRandom(23)
	const ring = new TorusGeometry(0.17, 0.045, 5, 10)
		.rotateX(Math.PI / 2)
		.translate(0, 0.08, -1.14)
	const compass = assemble([
		paint(turned(CASE, SIDES), BRASS, { random, face: 0.02 }),
		paint(ring, DARK_BRASS, { random, face: 0.02 }),
		...dial(random),
		...needle(random),
		...rum(random),
	])
	// Held up, so that its dial can be read.
	return compass.rotateX(0.95)
}
