import { BoxGeometry, type BufferGeometry } from "three"
import { paint, type Random } from "@/features/low-poly/low-poly"
import { cutOut, type Point } from "./shapes"

const INK = "#5a3820"
const TICK = "#b3261f"
const PILE = ["#5f3a20", "#754a2a", "#8a5a35"] as const
const WHITE = "#f6efd8"

const THICKNESS = 0.03

function round(
	[x, y]: Point,
	[width, height]: Point,
	sides: number,
): readonly Point[] {
	return Array.from({ length: sides }, (_, index): Point => {
		const angle = ((index + 0.5) / sides) * 2 * Math.PI
		return [
			x + (Math.sin(angle) * width) / 2,
			y + (Math.cos(angle) * height) / 2,
		]
	})
}

function stroke([fromX, fromY]: Point, [toX, toY]: Point, width = 0.026) {
	return new BoxGeometry(
		Math.hypot(toX - fromX, toY - fromY) + width / 2,
		width,
		THICKNESS,
	)
		.rotateZ(Math.atan2(toY - fromY, toX - fromX))
		.translate((fromX + toX) / 2, (fromY + toY) / 2, THICKNESS / 2)
}

// What to buy, drawn and not written: there is nothing to translate (ADR 0009).
const RUM: readonly (readonly Point[])[] = [
	[
		[-0.07, -0.1],
		[0.07, -0.1],
		[0.07, 0.01],
		[0.025, 0.05],
		[0.025, 0.12],
		[-0.025, 0.12],
		[-0.025, 0.05],
		[-0.07, 0.01],
	],
]
const LEMON: readonly (readonly Point[])[] = [
	[
		[-0.15, 0.02],
		[-0.11, 0.025],
		[-0.07, 0.06],
		[0, 0.08],
		[0.07, 0.06],
		[0.11, 0.025],
		[0.15, 0.02],
		[0.15, -0.02],
		[0.11, -0.025],
		[0.07, -0.06],
		[0, -0.08],
		[-0.07, -0.06],
		[-0.11, -0.025],
		[-0.15, -0.02],
	],
]
const FISH: readonly (readonly Point[])[] = [
	[
		[-0.14, 0],
		[-0.05, 0.07],
		[0.04, 0.05],
		[0.08, 0.01],
		[0.15, 0.07],
		[0.15, -0.07],
		[0.08, -0.01],
		[0.04, -0.05],
		[-0.05, -0.07],
	],
]
const CANDLE: readonly (readonly Point[])[] = [
	[
		[-0.035, -0.1],
		[0.035, -0.1],
		[0.035, 0.04],
		[-0.035, 0.04],
	],
	[
		[-0.03, 0.08],
		[0, 0.055],
		[0.03, 0.08],
		[0, 0.14],
	],
]

const LINE_HEIGHT = 0.31
const FIRST_LINE = 0.47
const BOX = 0.065

// Only the rum has been bought.
const LIST = [
	{ thing: RUM, count: 5, isBought: true },
	{ thing: LEMON, count: 2, isBought: false },
	{ thing: FISH, count: 3, isBought: false },
	{ thing: CANDLE, count: 1, isBought: false },
] as const

function tally(count: number) {
	const bars = Array.from({ length: Math.min(count, 4) }, (_, index) => {
		const x = 0.52 + index * 0.065
		return stroke([x, -0.07], [x + 0.01, 0.07])
	})
	return count < 5 ? bars : [...bars, stroke([0.48, -0.05], [0.77, 0.05])]
}

function shoppingList(random: Random) {
	return LIST.flatMap(({ thing, count, isBought }, line) => {
		const corners: readonly Point[] = [
			[-BOX, -BOX],
			[BOX, -BOX],
			[BOX, BOX],
			[-BOX, BOX],
		]
		const ink: BufferGeometry[] = [
			...corners.map((corner, index) =>
				stroke(corner, corners[(index + 1) % corners.length] ?? corner),
			),
			...thing.map((outline) =>
				cutOut(outline, THICKNESS).translate(0.29, 0, 0),
			),
			...tally(count),
		]
		const tick = isBought
			? [
					stroke([-0.05, 0.01], [-0.01, -0.05], 0.036),
					stroke([-0.01, -0.05], [0.1, 0.11], 0.036),
				]
			: []
		const y = FIRST_LINE - line * LINE_HEIGHT
		return [
			...ink.map((part) => paint(part, INK, { random })),
			...tick.map((part) =>
				paint(part.translate(0, 0, 0.012), TICK, { random }),
			),
		].map((part) => part.translate(0, y, 0))
	})
}

// Each coil lies a little over the one below.
function pile(random: Random) {
	const coil = (outline: readonly Point[], floor: number) =>
		paint(
			cutOut(outline, THICKNESS).translate(0, 0, floor * 0.012),
			PILE[floor] ?? INK,
			{ random },
		)
	const spot = (middle: Point, size: number, color: string, height: number) =>
		paint(
			cutOut(round(middle, [size, size], 7), 0.012).translate(0, 0, height),
			color,
			{ random },
		)
	const eyes = [-0.075, 0.075].flatMap((x) => [
		spot([x, -0.03], 0.1, WHITE, 0.055),
		spot([x + 0.01, -0.035], 0.045, INK, 0.067),
	])
	const smile = [
		stroke([-0.08, -0.13], [-0.03, -0.165]),
		stroke([-0.03, -0.165], [0.03, -0.165]),
		stroke([0.03, -0.165], [0.08, -0.13]),
	].map((part) => paint(part.translate(0, 0, 0.03), WHITE, { random }))
	return [
		coil(round([0, -0.15], [0.52, 0.2], 10), 0),
		coil(round([0, -0.01], [0.38, 0.19], 10), 1),
		coil(
			[
				[-0.12, 0.08],
				[0.12, 0.08],
				[0.13, 0.14],
				[0.07, 0.2],
				[0.04, 0.29],
				[-0.03, 0.21],
				[-0.12, 0.16],
			],
			2,
		),
		...eyes,
		...smile,
	]
}

// Flat, as seen from behind, with the roll on the right.
export function drawBackOfTheMap(random: Random) {
	return [
		...shoppingList(random).map((part) => part.translate(-0.05, 0, 0)),
		...pile(random).map((part) => part.translate(-0.68, -0.33, 0)),
	]
}
