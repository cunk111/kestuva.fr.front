import { BoxGeometry, CylinderGeometry, IcosahedronGeometry } from "three"
import { assemble, createRandom, paint } from "@/features/low-poly/low-poly"
import { cutOut, type Point, rope } from "./shapes"

const STEEL = "#aebcc3"
const EDGE = "#dfe8ea"
const BRASS = "#dba63c"
const LEATHER = "#6b4427"
const STRAP = "#8a5a35"

// From the guard up to the point, first along the blunt side, then back along the edge.
const BLADE: readonly Point[] = [
	[-0.13, 0],
	[-0.15, 0.5],
	[-0.09, 1.05],
	[0.1, 1.58],
	[0.5, 2.05],
	[0.4, 1.45],
	[0.25, 0.95],
	[0.17, 0.5],
	[0.15, 0],
]
const SHARP: readonly Point[] = [
	[0.12, 0.04],
	[0.14, 0.5],
	[0.21, 0.95],
	[0.36, 1.45],
	[0.56, 2.14],
	[0.5, 1.45],
	[0.34, 0.92],
	[0.24, 0.5],
	[0.2, 0.04],
]

export function buildCutlass() {
	const random = createRandom(29)
	const brass = { random, face: 0.025 }
	const grip = new CylinderGeometry(0.09, 0.11, 0.56, 7).translate(0, -0.34, 0)
	const windings = [-0.18, -0.32, -0.46].map((y) =>
		new CylinderGeometry(0.115, 0.115, 0.045, 7).translate(0, y, 0),
	)
	const guard = new CylinderGeometry(0.34, 0.26, 0.1, 9)
		.scale(1, 1, 0.62)
		.translate(0.05, -0.02, 0)
	const pommel = new IcosahedronGeometry(0.15, 0).translate(0, -0.68, 0)
	const bow = rope(
		[
			[0.34, -0.03, 0],
			[0.45, -0.26, 0],
			[0.36, -0.54, 0],
			[0.08, -0.7, 0],
		],
		0.05,
		{ lengths: 9 },
	)
	const collar = new BoxGeometry(0.36, 0.12, 0.13).translate(0.01, 0.07, 0)
	const cutlass = assemble([
		paint(cutOut(BLADE, 0.09).translate(0, 0, -0.045), STEEL, {
			random,
			face: 0.02,
		}),
		paint(cutOut(SHARP, 0.03).translate(0, 0, -0.015), EDGE, {
			random,
			face: 0.01,
		}),
		paint(grip, LEATHER, { random, face: 0.012 }),
		...windings.map((winding) => paint(winding, STRAP, { random })),
		...[guard, pommel, bow, collar].map((part) => paint(part, BRASS, brass)),
	])
	return cutlass.rotateZ(0.5)
}
