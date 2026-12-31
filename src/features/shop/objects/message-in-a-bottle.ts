import {
	BufferAttribute,
	type BufferGeometry,
	CylinderGeometry,
	TorusGeometry,
} from "three"
import { assemble, createRandom, paint } from "@/features/low-poly/low-poly"
import { type Point, turned } from "./shapes"

const GLASS = "#8fd6c8"
const PAPER = "#f0dfb0"
const RIBBON = "#b3261f"
const CORK = "#c99a62"

const SIDES = 10
const GLASS_OPACITY = 0.34

const BOTTLE: readonly Point[] = [
	[0, -0.94],
	[0.4, -1],
	[0.5, -0.88],
	[0.5, 0.18],
	[0.4, 0.42],
	[0.18, 0.62],
	[0.16, 0.98],
	[0.22, 1],
	[0.22, 1.1],
	[0.15, 1.1],
]

function withOpacity(geometry: BufferGeometry, opacity: number) {
	const color = geometry.getAttribute("color")
	const withAlpha = new Float32Array(color.count * 4)
	for (let index = 0; index < color.count; index += 1) {
		withAlpha.set(
			[color.getX(index), color.getY(index), color.getZ(index), opacity],
			index * 4,
		)
	}
	return geometry.setAttribute("color", new BufferAttribute(withAlpha, 4))
}

export function buildMessageInABottle() {
	const random = createRandom(43)
	const roll = new CylinderGeometry(0.17, 0.17, 1.05, 7)
	const ribbon = new TorusGeometry(0.175, 0.035, 4, 7).rotateX(Math.PI / 2)
	const cork = new CylinderGeometry(0.155, 0.125, 0.32, 7).translate(0, 1.13, 0)
	const message = [
		paint(roll, PAPER, { random, face: 0.02 }),
		paint(ribbon, RIBBON, { random, face: 0.02 }),
	].map((part) => part.rotateZ(0.2).translate(0, -0.36, 0))
	const bottle = assemble([
		withOpacity(assemble([...message, paint(cork, CORK, { random })]), 1),
		// Last, so that what it holds is already drawn when it covers it.
		withOpacity(
			paint(turned(BOTTLE, SIDES), GLASS, { random, face: 0.03 }),
			GLASS_OPACITY,
		),
	])
	// As the waves left it on the beach.
	return bottle.rotateZ(-0.5)
}
