import { useMemo, useRef } from "react"
import { IcosahedronGeometry, type Mesh, Object3D, Vector3 } from "three"
import {
	assemble,
	createRandom,
	paint,
	place,
	pole,
	type Random,
} from "@/features/low-poly/low-poly"
import { groundHeight } from "./island-layout"
import { type HermitCrabPlace, hermitCrabAt } from "./motion"
import { useMotion } from "./scene-time"

const SKIN = "#e8693f"
const EYE = "#26222a"
const SHELLS = [
	["#f3dcc0", "#d99a7c"],
	["#e9e3f0", "#a99ac6"],
	["#fbe7b4", "#dda14f"],
] as const

const WHORLS = 11

const helper = new Object3D()

function ball(
	random: Random,
	radius: number,
	[x, y, z]: [number, number, number],
	color: string,
	[width, height, depth]: [number, number, number] = [1, 1, 1],
) {
	return paint(
		place(
			new IcosahedronGeometry(radius, 1),
			(object) => {
				object.position.set(x, y, z)
				object.scale.set(width, height, depth)
			},
			helper,
		),
		color,
		{ random, face: 0.02 },
	)
}

// Whorls that shrink as they wind up and back, like a sea snail's shell.
function shell(random: Random, [light, dark]: readonly [string, string]) {
	return Array.from({ length: WHORLS }, (_, index) => {
		const share = index / (WHORLS - 1)
		const radius = 0.19 * (1 - share) ** 0.85 + 0.022
		const angle = index * 1.15
		const swing = 0.075 * (1 - share)
		return ball(
			random,
			radius,
			[
				Math.cos(angle) * swing,
				0.2 + share * 0.2 + Math.sin(angle) * swing * 0.6,
				-0.05 - share * 0.27,
			],
			index % 2 === 0 ? light : dark,
		)
	})
}

function body(random: Random) {
	const legs = [-1, 1].flatMap((side) =>
		[0.16, 0.08, 0].flatMap((z) => {
			const hip = new Vector3(side * 0.08, 0.1, z)
			const knee = new Vector3(side * 0.22, 0.17, z + 0.05)
			const foot = new Vector3(side * 0.29, -0.01, z + 0.08)
			return [
				pole(random, hip, knee, 0.024, SKIN),
				pole(random, knee, foot, 0.018, SKIN),
			]
		}),
	)
	// One claw is bigger than the other, as on a real hermit crab.
	const claws = ([-1, 1] as const).flatMap((side) => {
		const size = side > 0 ? 1.3 : 0.9
		return [
			pole(
				random,
				new Vector3(side * 0.08, 0.11, 0.18),
				new Vector3(side * 0.15, 0.12, 0.28),
				0.028,
				SKIN,
			),
			ball(
				random,
				0.058 * size,
				[side * 0.15, 0.13, 0.34],
				SKIN,
				[0.8, 1, 1.3],
			),
			ball(
				random,
				0.03 * size,
				[side * 0.11, 0.12, 0.36 + 0.03 * size],
				SKIN,
				[0.8, 0.8, 1.7],
			),
		]
	})
	const eyes = [-1, 1].flatMap((side) => [
		pole(
			random,
			new Vector3(side * 0.035, 0.15, 0.2),
			new Vector3(side * 0.055, 0.28, 0.25),
			0.013,
			SKIN,
		),
		ball(random, 0.03, [side * 0.055, 0.29, 0.255], EYE),
	])
	return [
		ball(random, 0.12, [0, 0.12, 0.12], SKIN, [0.95, 0.75, 1.1]),
		...legs,
		...claws,
		...eyes,
	]
}

function buildHermitCrab(seed: number) {
	const random = createRandom(seed)
	const colors = SHELLS[seed % SHELLS.length] ?? SHELLS[0]
	return assemble([...shell(random, colors), ...body(random)])
}

export function HermitCrab({ crab }: { crab: HermitCrabPlace }) {
	const geometry = useMemo(() => buildHermitCrab(crab.seed), [crab.seed])
	const mesh = useRef<Mesh>(null)
	useMotion((time) => {
		const place = hermitCrabAt(crab, time)
		// Rocks from side to side at each step.
		const rocking = Math.sin(time * 7 + crab.seed) * 0.035
		mesh.current?.position.set(place.x, groundHeight(place) - 0.03, place.z)
		mesh.current?.rotation.set(0, place.rotation, rocking)
	})
	return (
		<mesh ref={mesh} geometry={geometry} castShadow receiveShadow>
			<meshLambertMaterial vertexColors flatShading />
		</mesh>
	)
}
