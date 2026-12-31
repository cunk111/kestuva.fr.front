import { useMemo } from "react"
import {
	CylinderGeometry,
	DoubleSide,
	IcosahedronGeometry,
	Object3D,
	OctahedronGeometry,
} from "three"
import {
	assemble,
	between,
	box,
	createRandom,
	paint,
	place,
	type Random,
} from "@/features/low-poly/low-poly"
import { groundHeight, TREASURE_CHEST } from "./island-layout"

const WIDTH = 0.92
const DEPTH = 0.56
const HEIGHT = 0.42
const LID_ANGLE = -1.15

const WOOD = "#8a4f2d"
const IRON = "#4b4a52"
const GOLD = "#f5bf3a"
const GEMS = ["#d8435a", "#3f9fd0", "#4fb573"]

const helper = new Object3D()

function chestBox(random: Random) {
	const plankHeight = HEIGHT / 3
	const planks = [0, 1, 2].flatMap((row) => {
		const y = (row + 0.5) * plankHeight
		return [
			...[-1, 1].map((side) =>
				box(random, [WIDTH, plankHeight * 0.95, 0.06], WOOD, (plank) => {
					plank.position.set(0, y, (side * DEPTH) / 2)
				}),
			),
			...[-1, 1].map((side) =>
				box(random, [0.06, plankHeight * 0.95, DEPTH], WOOD, (plank) => {
					plank.position.set((side * WIDTH) / 2, y, 0)
				}),
			),
		]
	})
	const bands = [-0.36, 0.36].map((x) =>
		box(random, [0.09, HEIGHT + 0.02, DEPTH + 0.1], IRON, (band) => {
			band.position.set(x * WIDTH, HEIGHT / 2, 0)
		}),
	)
	const lock = box(random, [0.17, 0.17, 0.05], GOLD, (plate) => {
		plate.position.set(0, HEIGHT - 0.09, DEPTH / 2 + 0.05)
	})
	return [...planks, ...bands, lock]
}

// A half barrel, turned back around the hinge at the rear edge of the box.
function lid(random: Random) {
	const half = (length: number, radius: number, x: number, color: string) => {
		const geometry = new CylinderGeometry(
			radius,
			radius,
			length,
			8,
			1,
			false,
			0,
			Math.PI,
		)
		geometry.rotateZ(Math.PI / 2)
		geometry.translate(x, 0, DEPTH / 2)
		return paint(
			place(
				geometry,
				(object) => {
					object.position.set(0, HEIGHT + 0.02, -DEPTH / 2)
					object.rotation.x = LID_ANGLE
				},
				helper,
			),
			color,
			{ random, face: 0.025 },
		)
	}
	return [
		half(WIDTH + 0.04, DEPTH / 2 + 0.02, 0, WOOD),
		...[-0.36, 0.36].map((x) => half(0.09, DEPTH / 2 + 0.05, x * WIDTH, IRON)),
	]
}

function treasure(random: Random) {
	const heap = paint(
		place(
			new IcosahedronGeometry(1, 2),
			(object) => {
				object.position.set(0, HEIGHT - 0.08, 0)
				object.scale.set(WIDTH * 0.46, 0.17, DEPTH * 0.44)
			},
			helper,
		),
		GOLD,
		{ random, face: 0.05 },
	)
	const coin = (x: number, y: number, z: number, tilt: number) =>
		paint(
			place(
				new CylinderGeometry(0.062, 0.062, 0.02, 9),
				(object) => {
					object.position.set(x, y, z)
					object.rotation.set(
						between(random, -tilt, tilt),
						0,
						between(random, -tilt, tilt),
					)
				},
				helper,
			),
			GOLD,
			{ random, part: 0.05 },
		)
	const onTheHeap = Array.from({ length: 26 }, () => {
		const x = between(random, -0.85, 0.85)
		const z = between(random, -0.85, 0.85)
		const height = 0.17 * Math.sqrt(Math.max(1 - (x * x + z * z) * 0.7, 0))
		return coin(x * WIDTH * 0.43, HEIGHT - 0.07 + height, z * DEPTH * 0.4, 0.7)
	})
	const onTheSand = Array.from({ length: 9 }, () =>
		coin(
			between(random, -0.55, 0.65),
			-0.005,
			DEPTH / 2 + between(random, 0.12, 0.42),
			0.2,
		),
	)
	const gems = GEMS.map((color, index) =>
		paint(
			place(
				new OctahedronGeometry(0.075),
				(object) => {
					object.position.set((index - 1) * 0.24, HEIGHT + 0.11, 0.08)
					object.rotation.set(0.4, index, 0.3)
				},
				helper,
			),
			color,
			{ random, face: 0.06 },
		),
	)
	return [heap, ...onTheHeap, ...onTheSand, ...gems]
}

function buildTreasureChest() {
	const random = createRandom(41)
	return assemble([...chestBox(random), ...lid(random), ...treasure(random)])
}

export function TreasureChest() {
	const geometry = useMemo(buildTreasureChest, [])
	return (
		<mesh
			geometry={geometry}
			position={[
				TREASURE_CHEST.x,
				groundHeight(TREASURE_CHEST) - 0.03,
				TREASURE_CHEST.z,
			]}
			rotation-y={TREASURE_CHEST.rotation}
			castShadow
			receiveShadow
		>
			<meshLambertMaterial vertexColors flatShading side={DoubleSide} />
		</mesh>
	)
}
