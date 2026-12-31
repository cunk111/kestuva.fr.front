import { CylinderGeometry } from "three"
import { assemble, createRandom, paint } from "@/features/low-poly/low-poly"
import { type Point, turned } from "./shapes"

const LEATHER = "#6b4427"
const BRASS = "#dba63c"
const DARK_BRASS = "#b98525"
const LIGHT_BRASS = "#e8c063"
const GLASS = "#9fd3e0"
const EYEPIECE = "#3b2618"

const SIDES = 10

// A ring that hides where one tube goes into the next.
const ring = (radius: number, height: number, y: number) =>
	turned(
		[
			[radius - 0.08, y - height / 2],
			[radius, y - height / 2],
			[radius, y + height / 2],
			[radius - 0.12, y + height / 2],
		] satisfies readonly Point[],
		SIDES,
	)

const tube = (radius: number, from: number, to: number) =>
	new CylinderGeometry(radius, radius, to - from, SIDES, 1, true).translate(
		0,
		(from + to) / 2,
		0,
	)

const lens = (radius: number, y: number) =>
	new CylinderGeometry(radius, radius, 0.02, SIDES).translate(0, y, 0)

export function buildSpyglass() {
	const random = createRandom(31)
	const brass = { random, face: 0.025 }
	const spyglass = assemble([
		paint(tube(0.37, -1.05, -0.2), LEATHER, { random, face: 0.015 }),
		paint(tube(0.28, -0.25, 0.5), BRASS, brass),
		paint(tube(0.2, 0.45, 1.1), LIGHT_BRASS, brass),
		paint(ring(0.44, 0.16, -1.08), BRASS, brass),
		paint(ring(0.42, 0.12, -0.2), BRASS, brass),
		paint(ring(0.33, 0.12, 0.5), DARK_BRASS, brass),
		paint(ring(0.27, 0.16, 1.12), EYEPIECE, { random, face: 0.015 }),
		// A little inside the ring, which protects it.
		paint(lens(0.37, -1.1), GLASS, { random, face: 0.03 }),
		paint(lens(0.19, 1.15), GLASS, { random }),
	])
	return spyglass.rotateZ(-1.15)
}
