import { BoxGeometry, type BufferGeometry } from "three"
import {
	assemble,
	createRandom,
	paint,
	type Random,
} from "@/features/low-poly/low-poly"
import { fromTriangles, type Point, type Point3, quad, rope } from "./shapes"

const LEATHER = "#34313f"
const EDGE = "#5b5568"
const STRAP = "#6b4427"
const BRASS = "#dba63c"

// The head that nobody sees, seen from above: the strap goes around it, and the patch follows its curve.
const HEAD_WIDTH = 1.02
const HEAD_DEPTH = 0.92

const onHead = (x: number) =>
	HEAD_DEPTH * Math.sqrt(Math.max(0, 1 - (x / HEAD_WIDTH) ** 2))

const OUTLINE: readonly Point[] = [
	[-0.6, 0.36],
	[-0.2, 0.44],
	[0.2, 0.44],
	[0.6, 0.36],
	[0.66, 0.08],
	[0.46, -0.36],
	[0.18, -0.62],
	[-0.18, -0.62],
	[-0.46, -0.36],
	[-0.66, 0.08],
]

// From its middle to its edge: the share of the outline, and how far it stands out to leave room for the eye.
const RINGS: readonly Point[] = [
	[0, 0.2],
	[0.45, 0.17],
	[0.84, 0.07],
	[1, 0.05],
]

function patch(random: Random) {
	const ringAt = ([share, relief]: Point) =>
		OUTLINE.map(
			([x, y]): Point3 => [x * share, y * share, onHead(x * share) + relief],
		)
	const between = (inner: Point, outer: Point) => {
		const [from, to] = [ringAt(inner), ringAt(outer)]
		return fromTriangles(
			from.flatMap((corner, index) => {
				const next = (index + 1) % from.length
				const [b, c, d] = [to[index], to[next], from[next]]
				return b && c && d ? quad(corner, b, c, d) : []
			}),
		)
	}
	const parts: BufferGeometry[] = []
	RINGS.forEach((ring, index) => {
		const outer = RINGS[index + 1]
		if (outer !== undefined) {
			const color = index === RINGS.length - 2 ? EDGE : LEATHER
			parts.push(paint(between(ring, outer), color, { random, face: 0.015 }))
		}
	})
	return parts
}

const STRAP_POINTS = 14
// The strap climbs towards the back of the head.
const CLIMBS = 0.2

function strap(random: Random) {
	const points = Array.from({ length: STRAP_POINTS }, (_, index): Point3 => {
		const angle = (index / STRAP_POINTS) * 2 * Math.PI
		const back = (1 - Math.cos(angle)) / 2
		return [
			Math.sin(angle) * HEAD_WIDTH,
			// Flattened below, so that the tube becomes a band.
			(0.24 + CLIMBS * back) / 2,
			Math.cos(angle) * HEAD_DEPTH,
		]
	})
	const band = rope(points, 0.035, { lengths: 28, closed: true })
	const buckle = (width: number, height: number, depth: number) =>
		new BoxGeometry(width, height, depth).translate(
			0,
			0.24 + CLIMBS,
			-HEAD_DEPTH,
		)
	return [
		paint(band.scale(1, 2, 1), STRAP, { random, face: 0.012 }),
		paint(buckle(0.24, 0.22, 0.1), BRASS, { random, face: 0.02 }),
		paint(buckle(0.12, 0.11, 0.13), STRAP, { random }),
	]
}

export function buildEyePatch() {
	const random = createRandom(11)
	return assemble([...patch(random), ...strap(random)])
}
