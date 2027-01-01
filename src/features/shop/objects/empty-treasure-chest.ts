import {
	type BufferGeometry,
	CylinderGeometry,
	LatheGeometry,
	Object3D,
	Vector2,
} from "three"
import {
	assemble,
	box,
	createRandom,
	paint,
	type Random,
} from "@/features/low-poly/low-poly"
import type { Point3 } from "./shapes"

const WIDTH = 1.9
const DEPTH = 1.12
const HEIGHT = 0.84
const PLANKS = 3
const WALL = 0.09

const WOOD = "#a0642f"
const DARK_WOOD = "#7d4a24"
const INSIDE = "#4a2f1c"
const IRON = "#5d5a66"
const BRASS = "#dba63c"
const KEYHOLE = "#2c2a35"

const BANDS = [-0.62, 0.62]
export const OPEN = -1.9
const LID_SIDES = 8

// Around the middle of its floor.
function chestBox(random: Random) {
	const height = HEIGHT / PLANKS
	const planks = Array.from({ length: PLANKS }, (_, row) => {
		const y = (row + 0.5) * height
		return [-1, 1].flatMap((side) => [
			box(random, [WIDTH, height * 0.96, WALL], WOOD, (plank) => {
				plank.position.set(0, y, side * ((DEPTH - WALL) / 2))
			}),
			box(
				random,
				[WALL, height * 0.96, DEPTH - WALL * 2],
				DARK_WOOD,
				(plank) => {
					plank.position.set(side * ((WIDTH - WALL) / 2), y, 0)
				},
			),
		])
	}).flat()
	const bands = BANDS.flatMap((x) =>
		[-1, 1].map((side) =>
			box(random, [0.16, HEIGHT + 0.03, 0.05], IRON, (band) => {
				band.position.set(x, HEIGHT / 2, side * (DEPTH / 2 + 0.02))
			}),
		),
	)
	return [
		...planks,
		...bands,
		box(random, [WIDTH - WALL, 0.06, DEPTH - WALL], INSIDE, (floor) => {
			floor.position.set(0, 0.04, 0)
		}),
		box(random, [0.3, 0.3, 0.07], BRASS, (lock) => {
			lock.position.set(0, HEIGHT - 0.13, DEPTH / 2 + 0.03)
		}),
		box(random, [0.06, 0.13, 0.04], KEYHOLE, (hole) => {
			hole.position.set(0, HEIGHT - 0.15, DEPTH / 2 + 0.06)
		}),
	]
}

// Half a barrel, closed. It turns around the x axis, where its hinge is.
function chestLid(random: Random) {
	const barrel = new CylinderGeometry(
		DEPTH / 2,
		DEPTH / 2,
		WIDTH,
		LID_SIDES,
		1,
		false,
		0,
		Math.PI,
	)
	// Only around the wood: the lid is empty too.
	const band = new LatheGeometry(
		[
			new Vector2(DEPTH / 2 + 0.005, -0.08),
			new Vector2(DEPTH / 2 + 0.04, -0.08),
			new Vector2(DEPTH / 2 + 0.04, 0.08),
			new Vector2(DEPTH / 2 + 0.005, 0.08),
		],
		LID_SIDES,
		0,
		Math.PI,
	)
	const lay = (part: BufferGeometry, x: number) =>
		part.rotateZ(Math.PI / 2).translate(x, 0, DEPTH / 2)
	return [
		paint(lay(barrel, 0), WOOD, { random, face: 0.022 }),
		...BANDS.map((x) =>
			paint(lay(band.clone(), x), IRON, { random, face: 0.015 }),
		),
	]
}

// On the rear edge of the box.
const HINGE: Point3 = [0, HEIGHT - 0.01, -DEPTH / 2 + 0.03]

export function buildEmptyTreasureChest() {
	const random = createRandom(41)
	const lid = new Object3D()
	lid.position.set(...HINGE)
	lid.rotation.x = OPEN
	lid.updateMatrix()
	return assemble([
		...chestBox(random),
		...chestLid(random).map((part) => part.applyMatrix4(lid.matrix)),
	])
}

// The same chest in two parts, so that the lid can turn on its hinge: 0 is closed. Once closed, the chest
// fits in a ball of radius 1 around the point it moves from.
export function buildChestParts() {
	const random = createRandom(41)
	const middle = (HEIGHT + DEPTH / 2) / 2
	const scale = 1 / Math.hypot(WIDTH / 2, middle, DEPTH / 2)
	const [x, y, z] = HINGE
	const hinge: Point3 = [x * scale, (y - middle) * scale, z * scale]
	return {
		box: assemble(chestBox(random))
			.translate(0, -middle, 0)
			.scale(scale, scale, scale),
		lid: assemble(chestLid(random)).scale(scale, scale, scale),
		hinge,
	}
}
