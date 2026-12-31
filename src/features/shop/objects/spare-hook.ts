import {
	CatmullRomCurve3,
	CylinderGeometry,
	LatheGeometry,
	TubeGeometry,
	Vector2,
	Vector3,
} from "three"
import {
	assemble,
	createRandom,
	paint,
	type Random,
} from "@/features/low-poly/low-poly"

const LEATHER = "#a8713f"
const STRAP = "#6b4427"
const BRASS = "#dba63c"
const STEEL = "#b9c6cc"

const SIDES = 9

// From the wrist, open at the bottom, up to the brass collar.
const CUFF = [
	[0.44, -0.86],
	[0.52, -0.9],
	[0.42, 0.05],
	[0.3, 0.12],
	[0, 0.12],
] as const

function cuff(random: Random) {
	const leather = new LatheGeometry(
		CUFF.map(([x, y]) => new Vector2(x, y)),
		SIDES,
	)
	const ring = (top: number, bottom: number, height: number, y: number) =>
		new CylinderGeometry(top, bottom, height, SIDES).translate(0, y, 0)
	return [
		paint(leather, LEATHER, { random, face: 0.02 }),
		paint(ring(0.51, 0.54, 0.15, -0.7), STRAP, { random, face: 0.012 }),
		paint(ring(0.45, 0.47, 0.11, -0.13), STRAP, { random, face: 0.012 }),
		paint(ring(0.13, 0.2, 0.28, 0.24), BRASS, { random, face: 0.02 }),
	]
}

const BEND = new CatmullRomCurve3(
	[
		[0, 0.3],
		[0, 0.62],
		[0.05, 0.86],
		[0.3, 1.14],
		[0.66, 1.1],
		[0.84, 0.78],
		[0.7, 0.46],
		[0.5, 0.36],
	].map(([x = 0, y = 0]) => new Vector3(x, y, 0)),
)
const LENGTHS = 18
const STEEL_SIDES = 6
const THICKNESS = 0.105
// The share of its length after which the steel thins out, down to its point.
const THINS_FROM = 0.62

function steel(random: Random) {
	const tube = new TubeGeometry(BEND, LENGTHS, THICKNESS, STEEL_SIDES)
	const position = tube.getAttribute("position")
	const corner = new Vector3()
	for (let index = 0; index < position.count; index += 1) {
		// The corners come one ring after the other, the first corner of each ring twice.
		const share = Math.floor(index / (STEEL_SIDES + 1)) / LENGTHS
		const thickness = Math.min(1, (1 - share) / (1 - THINS_FROM)) ** 0.8
		const middle = BEND.getPointAt(share)
		corner.fromBufferAttribute(position, index).sub(middle)
		corner.multiplyScalar(thickness).add(middle)
		position.setXYZ(index, corner.x, corner.y, corner.z)
	}
	return paint(tube, STEEL, { random, face: 0.025 })
}

export function buildSpareHook() {
	const random = createRandom(7)
	return assemble([...cuff(random), steel(random)])
}
