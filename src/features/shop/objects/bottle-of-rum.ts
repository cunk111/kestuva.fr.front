import { BoxGeometry, CylinderGeometry, TorusGeometry } from "three"
import {
	assemble,
	createRandom,
	paint,
	type Random,
} from "@/features/low-poly/low-poly"
import { type Point, turned } from "./shapes"

const GLASS = "#6f3519"
const CORK = "#d8b27a"
const PAPER = "#ead7a4"
const INK = "#b3261f"
const ROPE = "#c9a468"

const SIDES = 10
const HALF_SIDE = Math.PI / SIDES

const BOTTLE: readonly Point[] = [
	[0, -1],
	[0.6, -1],
	[0.7, -0.86],
	[0.7, -0.08],
	[0.6, 0.16],
	[0.36, 0.36],
	[0.2, 0.46],
	[0.17, 0.84],
	[0.24, 0.87],
	[0.24, 0.97],
	[0.13, 0.98],
]

const LABEL_RADIUS = 0.72
const LABEL_MIDDLE = -0.47
// How far the flat face in the middle of the label is from the axis.
const LABEL_FRONT = LABEL_RADIUS * Math.cos(HALF_SIDE)

function label(random: Random) {
	const paper = new CylinderGeometry(
		LABEL_RADIUS,
		LABEL_RADIUS,
		0.56,
		5,
		1,
		true,
		-5 * HALF_SIDE,
		10 * HALF_SIDE,
	)
	const stroke = (angle: number) =>
		new BoxGeometry(0.075, 0.42, 0.03)
			.rotateZ(angle)
			.translate(0, LABEL_MIDDLE, LABEL_FRONT)
	return [
		paint(paper.translate(0, LABEL_MIDDLE, 0), PAPER, { random, face: 0.012 }),
		...[0.72, -0.72].map((angle) => paint(stroke(angle), INK, { random })),
	]
}

export function buildBottleOfRum() {
	const random = createRandom(17)
	// Half a side further, so that a flat face is behind the cross.
	const glass = turned(BOTTLE, SIDES).rotateY(HALF_SIDE)
	const cork = new CylinderGeometry(0.15, 0.125, 0.3, 7).translate(0, 1.06, 0)
	const ropes = [0.5, 0.57].map((y) =>
		new TorusGeometry(0.2, 0.045, 4, SIDES)
			.rotateX(Math.PI / 2)
			.translate(0, y, 0),
	)
	return assemble([
		paint(glass, GLASS, { random, face: 0.025 }),
		paint(cork, CORK, { random, face: 0.02 }),
		...ropes.map((ring) => paint(ring, ROPE, { random, face: 0.02 })),
		...label(random),
	])
}
