import {
	BoxGeometry,
	type BufferGeometry,
	ConeGeometry,
	CylinderGeometry,
	IcosahedronGeometry,
} from "three"
import {
	assemble,
	createRandom,
	paint,
	type Random,
} from "@/features/low-poly/low-poly"
import { cutOut, type Point } from "./shapes"

// The same colours as the parrot of the island.
const RED = "#dd2c22"
const BLUE = "#2166c4"
const YELLOW = "#f7c531"
const WHITE = "#fff6ea"
const DARK = "#231a1c"
const WOOD = "#a8713f"
const FEET = "#5d5866"

const PERCH = -0.62

const ball = (
	[width, height, depth]: readonly [number, number, number],
	[x, y, z]: readonly [number, number, number],
	detail = 1,
) =>
	new IcosahedronGeometry(1, detail)
		.scale(width, height, depth)
		.translate(x, y, z)

// Folded wings, seen from the side: how far in front, then how high. Each layer covers the one before.
const WING: readonly { outline: readonly Point[]; color: string }[] = [
	{
		color: BLUE,
		outline: [
			[0.26, 0.3],
			[0.24, -0.15],
			[0.02, -0.55],
			[-0.42, -1.02],
			[-0.4, -0.3],
			[-0.2, 0.3],
		],
	},
	{
		color: YELLOW,
		outline: [
			[0.28, 0.34],
			[0.26, -0.08],
			[0.08, -0.36],
			[-0.12, -0.42],
			[-0.32, -0.16],
			[-0.2, 0.34],
		],
	},
	{
		color: RED,
		outline: [
			[0.26, 0.38],
			[0.27, 0.08],
			[0.1, -0.12],
			[-0.12, -0.14],
			[-0.27, 0.06],
			[-0.16, 0.4],
			[0.06, 0.48],
		],
	},
]

function wing(random: Random, side: -1 | 1) {
	return WING.map(({ outline, color }, layer) =>
		paint(
			cutOut(outline, 0.07 + layer * 0.03)
				// The plate now faces the side, its front towards the beak.
				.rotateY(-Math.PI / 2)
				.scale(-side, 1, 1)
				.rotateZ(side * 0.1)
				.translate(side * 0.36, 0, -0.02),
			color,
			{ random, face: 0.03 },
		),
	)
}

function head(random: Random) {
	const beak = [
		new ConeGeometry(0.15, 0.34, 5).rotateX(2.1).translate(0, 0.74, 0.44),
		new ConeGeometry(0.1, 0.2, 5).rotateX(2.9).translate(0, 0.6, 0.38),
	]
	const crest = [-0.3, 0, 0.3].map((angle) =>
		new ConeGeometry(0.06, 0.26, 4)
			.rotateX(-0.5)
			.rotateZ(angle)
			.translate(-angle * 0.35, 1.14, -0.06),
	)
	return [
		paint(ball([0.35, 0.36, 0.36], [0, 0.8, 0.06]), RED, {
			random,
			face: 0.03,
		}),
		...crest.map((feather) => paint(feather, RED, { random, part: 0.03 })),
		...beak.map((part) => paint(part, DARK, { random, face: 0.02 })),
		...[-1, 1].flatMap((side) => [
			paint(ball([0.06, 0.14, 0.14], [side * 0.28, 0.82, 0.2], 1), WHITE, {
				random,
			}),
			paint(ball([0.05, 0.06, 0.06], [side * 0.325, 0.84, 0.24], 0), DARK, {
				random,
			}),
		]),
	]
}

function tail(random: Random) {
	const feather = (
		[x, y]: Point,
		length: number,
		color: string,
	): BufferGeometry =>
		paint(
			new BoxGeometry(0.17, length, 0.06)
				.translate(0, -length / 2, 0)
				.rotateX(0.3)
				.translate(x, y, -0.28),
			color,
			{ random, face: 0.02 },
		)
	return [
		feather([-0.15, -0.4], 0.85, BLUE),
		feather([0.15, -0.4], 0.85, BLUE),
		feather([0, -0.4], 1.1, RED),
	]
}

export function buildSecretTellingParrot() {
	const random = createRandom(53)
	const perch = new CylinderGeometry(0.085, 0.085, 1.7, 7)
		.rotateZ(Math.PI / 2)
		.translate(0, PERCH, 0.04)
	const knobs = [-0.87, 0.87].map((x) =>
		ball([0.12, 0.12, 0.12], [x, PERCH, 0.04], 0),
	)
	const claws = [-0.17, 0.17].flatMap((x) =>
		[-0.06, 0, 0.06].map((shift) =>
			new BoxGeometry(0.045, 0.1, 0.24).translate(
				x + shift,
				PERCH + 0.07,
				0.07,
			),
		),
	)
	return assemble([
		paint(ball([0.42, 0.64, 0.42], [0, 0.04, 0]), RED, { random, face: 0.03 }),
		...head(random),
		...wing(random, -1),
		...wing(random, 1),
		...tail(random),
		...[perch, ...knobs].map((part) =>
			paint(part, WOOD, { random, face: 0.02 }),
		),
		...claws.map((claw) => paint(claw, FEET, { random })),
	])
}
