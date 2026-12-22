import { useMemo } from "react"
import {
	BoxGeometry,
	CylinderGeometry,
	IcosahedronGeometry,
	Object3D,
	TorusGeometry,
	Vector3,
} from "three"
import { groundHeight, HUT } from "./island-layout"
import {
	alongSegment,
	assemble,
	between,
	createRandom,
	paint,
	place,
	type Random,
} from "./low-poly"

const WIDTH = 2.1
const DEPTH = 1.8
const WALL_HEIGHT = 1.35
const GABLE_HEIGHT = 0.95
const FLOOR_HEIGHT = 0.26
const PORCH_DEPTH = 0.75
const PLANK_WIDTH = 0.23
const ROOF_OVERHANG = 0.34

const WOOD = "#a57a50"
const DARK_WOOD = "#6d4a30"
const FLOOR_WOOD = "#b88d5f"
const THATCH = "#d3ad62"
const DOOR = "#2f7f7a"
const BRASS = "#e2b34a"
const WINDOW_GLASS = "#ffe9a8"
const FLAG = "#2b2930"
const BONE = "#f3ead6"

const helper = new Object3D()

function box(
	random: Random,
	[width, height, depth]: [number, number, number],
	color: string,
	transform: (object: Object3D) => void,
	part = 0.03,
) {
	const geometry = new BoxGeometry(width, height, depth)
	return paint(place(geometry, transform, helper), color, { random, part })
}

function pole(
	random: Random,
	from: Vector3,
	to: Vector3,
	radius: number,
	color = DARK_WOOD,
) {
	const geometry = new CylinderGeometry(
		radius * 0.9,
		radius,
		from.distanceTo(to),
		7,
	)
	geometry.applyMatrix4(alongSegment(from, to))
	return paint(geometry, color, { random, part: 0.02, face: 0.012 })
}

function floor(random: Random) {
	const length = DEPTH + PORCH_DEPTH
	const planks = Math.round((WIDTH + 0.3) / PLANK_WIDTH)
	return [
		...Array.from({ length: planks }, (_, index) =>
			box(
				random,
				[PLANK_WIDTH * 0.93, 0.07, length + between(random, -0.06, 0.08)],
				FLOOR_WOOD,
				(plank) => {
					plank.position.set(
						(index - (planks - 1) / 2) * PLANK_WIDTH,
						FLOOR_HEIGHT,
						PORCH_DEPTH / 2,
					)
				},
			),
		),
		...[-1, 1].flatMap((side) =>
			[-DEPTH / 2, 0.2, DEPTH / 2 + PORCH_DEPTH - 0.1].map((z) =>
				pole(
					random,
					new Vector3(side * (WIDTH / 2), -0.4, z),
					new Vector3(side * (WIDTH / 2), FLOOR_HEIGHT - 0.03, z),
					0.09,
				),
			),
		),
		box(random, [0.85, 0.09, 0.26], FLOOR_WOOD, (step) => {
			step.position.set(-0.42, 0.1, DEPTH / 2 + PORCH_DEPTH + 0.16)
			step.rotation.y = 0.05
		}),
	]
}

function gableHeightAt(x: number) {
	return GABLE_HEIGHT * Math.max(1 - Math.abs(x) / (WIDTH / 2), 0)
}

function walls(random: Random) {
	const across = Math.round(WIDTH / PLANK_WIDTH)
	const along = Math.round(DEPTH / PLANK_WIDTH)
	const upright = (height: number, transform: (plank: Object3D) => void) =>
		box(random, [PLANK_WIDTH * 0.96, height, 0.07], WOOD, transform, 0.045)

	const frontAndBack = [-1, 1].flatMap((side) =>
		Array.from({ length: across }, (_, index) => {
			const x = (index - (across - 1) / 2) * (WIDTH / across)
			const plank = new BoxGeometry(PLANK_WIDTH * 0.96, 1, 0.07)
			// The top of each plank is cut along the slope of the roof.
			const position = plank.getAttribute("position")
			for (let vertex = 0; vertex < position.count; vertex += 1) {
				const top = WALL_HEIGHT + gableHeightAt(x + position.getX(vertex))
				position.setY(vertex, position.getY(vertex) > 0 ? top : 0)
			}
			plank.translate(
				x,
				FLOOR_HEIGHT,
				side * (DEPTH / 2) + between(random, -0.012, 0.012),
			)
			return paint(plank, WOOD, { random, part: 0.045 })
		}),
	)
	const sides = [-1, 1].flatMap((side) =>
		Array.from({ length: along }, (_, index) =>
			upright(WALL_HEIGHT, (plank) => {
				plank.position.set(
					side * (WIDTH / 2) + between(random, -0.012, 0.012),
					FLOOR_HEIGHT + WALL_HEIGHT / 2,
					(index - (along - 1) / 2) * (DEPTH / along),
				)
				plank.rotation.y = Math.PI / 2
			}),
		),
	)
	const corners = [-1, 1].flatMap((side) =>
		[-1, 1].map((end) =>
			pole(
				random,
				new Vector3(side * (WIDTH / 2), FLOOR_HEIGHT, end * (DEPTH / 2)),
				new Vector3(
					side * (WIDTH / 2 + 0.03),
					FLOOR_HEIGHT + WALL_HEIGHT + 0.05,
					end * (DEPTH / 2 + 0.02),
				),
				0.085,
			),
		),
	)
	return [...frontAndBack, ...sides, ...corners]
}

// Rows of palm-leaf bundles, laid from the eaves up so that each row covers the top of the last.
function thatch(random: Random) {
	const rows = 4
	const eave = WIDTH / 2 + ROOF_OVERHANG
	const slope = Math.atan2(GABLE_HEIGHT, WIDTH / 2)
	const slopeLength = eave / Math.cos(slope)
	const ridgeHeight = FLOOR_HEIGHT + WALL_HEIGHT + GABLE_HEIGHT + 0.08
	const front = DEPTH / 2 + PORCH_DEPTH + 0.08
	const back = -DEPTH / 2 - ROOF_OVERHANG
	const bundles = 13

	const bundle = (side: number, row: number, index: number) => {
		const length = slopeLength / rows + 0.26 + between(random, -0.05, 0.09)
		const width = (front - back) / bundles
		const geometry = new BoxGeometry(length, 0.1, width * 1.1)
		// Thin at the top, thick and ragged at the bottom.
		const position = geometry.getAttribute("position")
		for (let vertex = 0; vertex < position.count; vertex += 1) {
			if (position.getX(vertex) < 0) {
				position.setY(vertex, position.getY(vertex) * 0.4)
			} else {
				position.setZ(vertex, position.getZ(vertex) * 0.72)
			}
		}
		const fromRidge = ((row + 0.5) / rows) * slopeLength + 0.06
		place(
			geometry,
			(object) => {
				object.rotation.order = "YZX"
				object.rotation.y = side > 0 ? 0 : Math.PI
				object.rotation.z = -slope - 0.06 + between(random, -0.03, 0.03)
				object.position.set(
					side * Math.cos(slope) * fromRidge,
					ridgeHeight - Math.sin(slope) * fromRidge + (rows - row) * 0.018,
					back + (index + 0.5) * width + between(random, -0.02, 0.02),
				)
			},
			helper,
		)
		return paint(geometry, THATCH, { random, part: 0.055, face: 0.015 })
	}

	return [
		...[-1, 1].flatMap((side) =>
			Array.from({ length: rows }, (_, row) =>
				Array.from({ length: bundles }, (_, index) => bundle(side, row, index)),
			).flat(),
		),
		pole(
			random,
			new Vector3(0, ridgeHeight + 0.09, back - 0.12),
			new Vector3(0, ridgeHeight + 0.09, front + 0.16),
			0.1,
			"#b98f4c",
		),
	]
}

function porch(random: Random) {
	const z = DEPTH / 2 + PORCH_DEPTH - 0.1
	const top = FLOOR_HEIGHT + WALL_HEIGHT - 0.02
	const x = WIDTH / 2
	return [
		...[-1, 1].map((side) =>
			pole(
				random,
				new Vector3(side * x, FLOOR_HEIGHT, z),
				new Vector3(side * (x - 0.03), top, z),
				0.065,
			),
		),
		pole(
			random,
			new Vector3(-x - 0.22, top, z),
			new Vector3(x + 0.22, top + 0.02, z),
			0.055,
		),
	]
}

function doorAndWindow(random: Random) {
	const wall = DEPTH / 2 + 0.05
	const door = { x: -0.42, width: 0.62, height: 1.08 }
	const window = { x: 0.5, y: FLOOR_HEIGHT + 0.86, radius: 0.27 }
	const doorCentre = FLOOR_HEIGHT + door.height / 2 + 0.03

	const roundFrame = (depth: number, side: number) =>
		paint(
			place(
				new TorusGeometry(window.radius, 0.055, 6, 14),
				(frame) => {
					frame.position.set(window.x * side, window.y, depth)
				},
				helper,
			),
			DARK_WOOD,
			{ random, face: 0.015 },
		)
	const glass = (depth: number, side: number) =>
		paint(
			place(
				new CylinderGeometry(window.radius, window.radius, 0.03, 14),
				(pane) => {
					pane.position.set(window.x * side, window.y, depth)
					pane.rotation.x = Math.PI / 2
				},
				helper,
			),
			WINDOW_GLASS,
			{ random },
		)
	const crossBars = (depth: number, side: number) =>
		[0, Math.PI / 2].map((angle) =>
			box(random, [window.radius * 2, 0.045, 0.045], DARK_WOOD, (bar) => {
				bar.position.set(window.x * side, window.y, depth)
				bar.rotation.z = angle
			}),
		)

	return [
		...[-1, 0, 1].map((index) =>
			box(
				random,
				[door.width / 3 - 0.012, door.height, 0.06],
				DOOR,
				(plank) => {
					plank.position.set(
						door.x + (index * door.width) / 3,
						doorCentre,
						wall,
					)
				},
			),
		),
		...[0.26, -0.26].map((offset) =>
			box(random, [door.width * 0.92, 0.09, 0.03], "#25645f", (bar) => {
				bar.position.set(door.x, doorCentre + offset, wall + 0.045)
			}),
		),
		...[-1, 1].map((side) =>
			box(random, [0.09, door.height + 0.1, 0.1], DARK_WOOD, (jamb) => {
				jamb.position.set(
					door.x + side * (door.width / 2 + 0.04),
					doorCentre + 0.03,
					wall,
				)
			}),
		),
		box(random, [door.width + 0.26, 0.1, 0.12], DARK_WOOD, (lintel) => {
			lintel.position.set(door.x, FLOOR_HEIGHT + door.height + 0.1, wall)
			lintel.rotation.z = -0.03
		}),
		paint(
			place(
				new IcosahedronGeometry(0.042, 1),
				(knob) => {
					knob.position.set(door.x + 0.2, doorCentre, wall + 0.07)
				},
				helper,
			),
			BRASS,
			{ random },
		),
		roundFrame(wall, 1),
		glass(wall - 0.005, 1),
		...crossBars(wall + 0.01, 1),
		// The back wall has a window too: every side of the island can be seen.
		roundFrame(-wall, 0),
		glass(-wall + 0.005, 0),
		...crossBars(-wall - 0.01, 0),
	]
}

// A black flag is what makes the hut a pirate's hut.
function flag(random: Random) {
	const base = new Vector3(
		0,
		FLOOR_HEIGHT + WALL_HEIGHT + GABLE_HEIGHT,
		-DEPTH / 2 - 0.1,
	)
	const top = base.clone().add(new Vector3(-0.08, 1.35, -0.05))
	const columns = 6
	const length = 0.92
	const height = 0.56
	const cloth = Array.from({ length: columns }, (_, index) => {
		const share = (index + 0.5) / columns
		return box(
			random,
			[length / columns + 0.012, height * (1 - share * 0.12), 0.022],
			FLAG,
			(strip) => {
				strip.position.set(
					top.x + 0.03 + share * length,
					top.y - height / 2 - 0.04 - share * 0.05,
					top.z + Math.sin(share * 5) * 0.05,
				)
				strip.rotation.y = -Math.cos(share * 5) * 0.27
			},
			0.012,
		)
	})
	const emblem = [-1, 1].flatMap((face) => {
		const centre = new Vector3(
			top.x + length * 0.5,
			top.y - height * 0.47,
			top.z + 0.03 + face * 0.028,
		)
		const bone = (angle: number) =>
			box(random, [0.36, 0.04, 0.02], BONE, (object) => {
				object.position.copy(centre).setY(centre.y - 0.07)
				object.rotation.z = angle
			})
		const skull = paint(
			place(
				new IcosahedronGeometry(0.1, 1),
				(object) => {
					object.position.copy(centre).setY(centre.y + 0.06)
					object.scale.z = 0.3
				},
				helper,
			),
			BONE,
			{ random },
		)
		return [bone(0.5), bone(-0.5), skull]
	})
	return [pole(random, base, top, 0.035), ...cloth, ...emblem]
}

function buildHut() {
	const random = createRandom(5)
	return assemble([
		...floor(random),
		...walls(random),
		...thatch(random),
		...porch(random),
		...doorAndWindow(random),
		...flag(random),
	])
}

export function Hut() {
	const geometry = useMemo(buildHut, [])
	return (
		<mesh
			geometry={geometry}
			position={[HUT.x, groundHeight(HUT), HUT.z]}
			rotation-y={HUT.rotation}
			castShadow
			receiveShadow
		>
			<meshLambertMaterial vertexColors flatShading />
		</mesh>
	)
}
