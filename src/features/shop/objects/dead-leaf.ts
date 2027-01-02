import { CylinderGeometry } from "three"
import { assemble, createRandom, paint } from "@/features/low-poly/low-poly"
import { fromTriangles, type Point3, quad } from "./shapes"

const LIGHT_HALF = "#d88a35"
const DARK_HALF = "#b9682a"
const STEM = "#6b3a1c"

// From the stem to the tip, curled up as a dry leaf is: its middle, then the edge of its right half.
const MIDDLE: readonly Point3[] = [
	[0, -1, 0.1],
	[0, -0.6, 0],
	[0, -0.2, -0.04],
	[0, 0.2, -0.02],
	[0, 0.6, 0.06],
	[0, 1.15, 0.3],
]
const EDGE: readonly Point3[] = [
	[0, -1, 0.1],
	[0.5, -0.72, 0.16],
	[0.38, -0.3, 0.2],
	[0.7, 0.08, 0.36],
	[0.34, 0.5, 0.26],
	[0, 1.15, 0.3],
]

// "side" is 1 for the right half, and -1 for the left one.
function half(side: number) {
	const mirrored = ([x, y, z]: Point3): Point3 => [x * side, y, z]
	return fromTriangles(
		MIDDLE.flatMap((middle, index) => {
			const edge = EDGE[index]
			const nextEdge = EDGE[index + 1]
			const nextMiddle = MIDDLE[index + 1]
			return edge && nextEdge && nextMiddle
				? quad(
						mirrored(middle),
						mirrored(edge),
						mirrored(nextEdge),
						mirrored(nextMiddle),
					)
				: []
		}),
	)
}

// Upright, and a little more than 2 high.
export function buildDeadLeaf() {
	const random = createRandom(53)
	return assemble([
		paint(half(1), LIGHT_HALF, { random, face: 0.02 }),
		paint(half(-1), DARK_HALF, { random, face: 0.02 }),
		paint(
			new CylinderGeometry(0.03, 0.05, 0.6, 5).translate(0, -1.2, 0.02),
			STEM,
			{ random },
		),
	])
}
