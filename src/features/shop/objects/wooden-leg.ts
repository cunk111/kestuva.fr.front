import { BoxGeometry, CylinderGeometry } from "three"
import {
	assemble,
	createRandom,
	paint,
	type Random,
} from "@/features/low-poly/low-poly"
import { type Point, turned } from "./shapes"

const OAK = "#b07a45"
const LEATHER = "#6b4427"
const IRON = "#5d5a66"
const BRASS = "#dba63c"

const SIDES = 10

// From the floor up, as turned on a lathe, then down again inside the cup that holds the knee.
const LEG: readonly Point[] = [
	[0, -1.3],
	[0.14, -1.3],
	[0.13, -0.92],
	[0.22, -0.84],
	[0.22, -0.76],
	[0.14, -0.68],
	[0.2, -0.1],
	[0.3, 0.02],
	[0.3, 0.1],
	[0.2, 0.2],
	[0.46, 0.62],
	[0.5, 0.96],
	[0.42, 0.96],
	[0.38, 0.66],
	[0, 0.56],
]

const TOP_STRAP: readonly Point[] = [
	[0.47, 1.38],
	[0.53, 1.38],
	[0.53, 1.56],
	[0.47, 1.56],
	[0.47, 1.38],
]

function straps(random: Random) {
	const leather = { random, face: 0.012 }
	const upright = (side: number) =>
		new BoxGeometry(0.05, 0.92, 0.17).translate(side * 0.51, 1.08, 0)
	const buckle = (size: number, depth: number, z: number) =>
		new BoxGeometry(size * 1.2, size, depth).translate(0, 1.47, z)
	return [
		paint(turned(TOP_STRAP, SIDES), LEATHER, leather),
		paint(
			new CylinderGeometry(0.515, 0.5, 0.12, SIDES, 1, true).translate(
				0,
				0.76,
				0,
			),
			LEATHER,
			leather,
		),
		...[-1, 1].map((side) => paint(upright(side), LEATHER, leather)),
		paint(buckle(0.25, 0.05, 0.53), BRASS, { random, face: 0.02 }),
		paint(buckle(0.12, 0.07, 0.53), LEATHER, leather),
	]
}

export function buildWoodenLeg() {
	const random = createRandom(13)
	const tip = new CylinderGeometry(0.17, 0.19, 0.16, SIDES)
	return assemble([
		paint(turned(LEG, SIDES), OAK, { random, face: 0.022 }),
		paint(tip.translate(0, -1.28, 0), IRON, { random, face: 0.015 }),
		...straps(random),
	])
}
