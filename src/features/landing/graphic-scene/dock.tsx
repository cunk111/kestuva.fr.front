import { useMemo } from "react"
import { Object3D, TorusGeometry, Vector3 } from "three"
import {
	assemble,
	between,
	box,
	createRandom,
	paint,
	place,
	pole,
	type Random,
} from "@/features/low-poly/low-poly"
import { DECK_HEIGHT, dockPosts } from "./dock-shape"
import { DOCK } from "./island-layout"

const PLANK_WIDTH = 0.25
const PLANK_THICKNESS = 0.07

const DECK_WOOD = "#b88d5f"
const POST_WOOD = "#6d4a30"
const ROPE = "#e6d3a3"

const helper = new Object3D()

// From the start of the dock to a point of the scene. "y" is the height above the sea.
function onDock(across: number, y: number, along: number) {
	const { sin, cos } = Math
	return new Vector3(
		DOCK.x + sin(DOCK.rotation) * along + cos(DOCK.rotation) * across,
		y,
		DOCK.z + cos(DOCK.rotation) * along - sin(DOCK.rotation) * across,
	)
}

function deck(random: Random) {
	const planks = Math.round(DOCK.length / PLANK_WIDTH)
	const step = DOCK.length / planks
	return Array.from({ length: planks }, (_, index) =>
		box(
			random,
			[DOCK.width + between(random, 0, 0.1), PLANK_THICKNESS, step * 0.9],
			DECK_WOOD,
			(plank) => {
				plank.position.copy(
					onDock(
						between(random, -0.02, 0.02),
						DECK_HEIGHT - PLANK_THICKNESS / 2,
						(index + 0.5) * step,
					),
				)
				plank.rotation.y = DOCK.rotation + between(random, -0.025, 0.025)
			},
			0.045,
		),
	)
}

function frame(random: Random) {
	const y = DECK_HEIGHT - PLANK_THICKNESS - 0.05
	const posts = dockPosts()
	return [
		...posts.map(({ x, z, bottom, top }) =>
			pole(
				random,
				new Vector3(x, bottom, z),
				new Vector3(x, top, z),
				0.085,
				POST_WOOD,
			),
		),
		// Two beams carry the planks, and a crossbar joins the posts of each pair.
		...[-1, 1].map((side) =>
			pole(
				random,
				onDock(side * DOCK.width * 0.36, y, 0.08),
				onDock(side * DOCK.width * 0.36, y, DOCK.length - 0.08),
				0.05,
				POST_WOOD,
			),
		),
		...posts
			.filter(({ side }) => side === 1)
			.map(({ along }) =>
				pole(
					random,
					onDock(-DOCK.width / 2 - 0.16, y - 0.09, along),
					onDock(DOCK.width / 2 + 0.16, y - 0.09, along),
					0.05,
					POST_WOOD,
				),
			),
	]
}

// Turns of rope around the last two posts, where boats moor.
function ropes(random: Random) {
	return dockPosts()
		.slice(-2)
		.flatMap(({ x, z, top }) =>
			[0.14, 0.2].map((below) =>
				paint(
					place(
						new TorusGeometry(0.095, 0.033, 5, 9),
						(ring) => {
							ring.position.set(x, top - below, z)
							ring.rotation.x = Math.PI / 2
						},
						helper,
					),
					ROPE,
					{ random, face: 0.02 },
				),
			),
		)
}

function buildDock() {
	const random = createRandom(53)
	return assemble([...deck(random), ...frame(random), ...ropes(random)])
}

export function Dock() {
	const geometry = useMemo(buildDock, [])
	return (
		<mesh geometry={geometry} castShadow receiveShadow>
			<meshLambertMaterial vertexColors flatShading />
		</mesh>
	)
}
