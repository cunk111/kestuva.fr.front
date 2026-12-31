import {
	BoxGeometry,
	type BufferGeometry,
	CylinderGeometry,
	IcosahedronGeometry,
} from "three"
import {
	assemble,
	createRandom,
	paint,
	type Random,
} from "@/features/low-poly/low-poly"
import { fromTriangles, type Point3, quad } from "./shapes"

const WOOD = "#a8713f"
const BRASS = "#dba63c"
const CLOTH = "#2b2930"
const BONE = "#f3ead6"
const ROPE = "#c9a468"

const LENGTH = 1.75
const HEIGHT = 1.15
const COLUMNS = 9
const ROWS = 3
const TOP = 1.28

// The wind: nothing next to the pole, more and more towards the free end.
const wave = (x: number) => Math.sin(x * 4.2) * 0.13 * Math.min(1, x * 1.6)

function cloth() {
	const corner = (column: number, row: number): Point3 => {
		const x = (column / COLUMNS) * LENGTH
		const tail = column === COLUMNS && row > 0 && row < ROWS ? -0.12 : 0
		return [x + tail, TOP - (row / ROWS) * HEIGHT - x * 0.06, wave(x)]
	}
	return fromTriangles(
		Array.from({ length: COLUMNS }, (_, column) =>
			Array.from({ length: ROWS }, (_, row) =>
				quad(
					corner(column, row),
					corner(column, row + 1),
					corner(column + 1, row + 1),
					corner(column + 1, row),
				),
			).flat(),
		).flat(),
	)
}

// Goes through the cloth, so that it shows on both sides, and lies along the wave.
function skull(random: Random) {
	const x = LENGTH * 0.47
	const y = TOP - HEIGHT * 0.44
	const sockets = [-1, 1].flatMap((face) => [
		...[-0.1, 0.1].map((side) =>
			new IcosahedronGeometry(0.07, 0).translate(side, 0.05, face * 0.13),
		),
		new BoxGeometry(0.045, 0.07, 0.05).translate(0, -0.07, face * 0.13),
	])
	const bones = [-0.5, 0.5].map((angle) =>
		new BoxGeometry(0.86, 0.075, 0.16).rotateZ(angle).translate(0, -0.27, 0),
	)
	const ends = [-0.5, 0.5].flatMap((angle) =>
		[-1, 1].map((side) =>
			new IcosahedronGeometry(0.075, 0)
				.translate(side * 0.43, 0, 0)
				.rotateZ(angle)
				.translate(0, -0.27, 0),
		),
	)
	const head = new IcosahedronGeometry(0.25, 1).scale(1, 0.95, 0.58)
	const jaw = new BoxGeometry(0.24, 0.17, 0.2).translate(0, -0.22, 0)
	const slope = (wave(x + 0.3) - wave(x - 0.3)) / 0.6
	const place = (part: BufferGeometry) =>
		part.rotateY(-Math.atan(slope)).translate(x, y, wave(x))
	return [
		...[head.translate(0, 0.03, 0), jaw, ...bones, ...ends].map((part) =>
			paint(place(part), BONE, { random, face: 0.012 }),
		),
		...sockets.map((part) => paint(place(part), CLOTH, { random })),
	]
}

export function buildBlackFlag() {
	const random = createRandom(37)
	const pole = new CylinderGeometry(0.05, 0.065, 2.75, 7).translate(-0.05, 0, 0)
	const knob = new IcosahedronGeometry(0.12, 0).translate(-0.05, 1.42, 0)
	const ties = [TOP - 0.08, TOP - HEIGHT + 0.08].map((y) =>
		new CylinderGeometry(0.085, 0.085, 0.07, 7).translate(-0.05, y, 0),
	)
	return assemble([
		paint(pole, WOOD, { random, face: 0.02 }),
		paint(knob, BRASS, { random, face: 0.03 }),
		...ties.map((tie) => paint(tie, ROPE, { random, face: 0.02 })),
		paint(cloth(), CLOTH, { random, face: 0.012 }),
		...skull(random),
	])
}
