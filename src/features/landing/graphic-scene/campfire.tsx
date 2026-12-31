import { useMemo, useRef } from "react"
import {
	ConeGeometry,
	CylinderGeometry,
	DodecahedronGeometry,
	type Mesh,
	Object3D,
	type PointLight,
	Vector3,
} from "three"
import {
	assemble,
	between,
	createRandom,
	paint,
	place,
	pole,
	type Random,
} from "@/features/low-poly/low-poly"
import { CAMPFIRE, groundHeight } from "./island-layout"
import { flickerAt } from "./motion"
import { useMotion } from "./scene-time"

const STONE = "#9a9794"
const ASH = "#57504b"
const LOG = "#7d5535"
const CHARRED = "#3a2e29"

// From the outside of the fire to its heart.
const FLAMES = [
	{ color: "#f2622b", count: 6, spread: 0.19, height: 0.36, radius: 0.11 },
	{ color: "#ff9d2e", count: 5, spread: 0.11, height: 0.6, radius: 0.11 },
	{ color: "#ffe07a", count: 3, spread: 0.05, height: 0.9, radius: 0.1 },
]
const FIRELIGHT = "#ff8b3d"
const FIRELIGHT_INTENSITY = 11

const STONES = 10
const LOGS = 6
const RADIUS = 0.42

const helper = new Object3D()

function stones(random: Random) {
	return Array.from({ length: STONES }, (_, index) => {
		const angle = (index / STONES) * 2 * Math.PI
		return paint(
			place(
				new DodecahedronGeometry(between(random, 0.1, 0.135)),
				(object) => {
					object.position.set(
						Math.cos(angle) * RADIUS,
						0.04,
						Math.sin(angle) * RADIUS,
					)
					object.rotation.set(random() * 3, random() * 3, 0)
					object.scale.y = 0.8
				},
				helper,
			),
			STONE,
			{ random, part: 0.06, face: 0.02 },
		)
	})
}

// Logs leaning on each other, their tops blackened by the last fire.
function logs(random: Random) {
	return Array.from({ length: LOGS }, (_, index) => {
		const angle = ((index + between(random, -0.2, 0.2)) / LOGS) * 2 * Math.PI
		const foot = new Vector3(Math.cos(angle) * 0.29, 0, Math.sin(angle) * 0.29)
		const top = new Vector3(
			-Math.cos(angle) * 0.07,
			between(random, 0.46, 0.56),
			-Math.sin(angle) * 0.07,
		)
		const burnt = foot.clone().lerp(top, 0.6)
		return [
			pole(random, foot, burnt, 0.055, LOG),
			pole(random, burnt, top, 0.05, CHARRED),
		]
	}).flat()
}

function buildCampfire() {
	const random = createRandom(53)
	const ashes = paint(new CylinderGeometry(0.36, 0.4, 0.06, 12), ASH, {
		random,
		face: 0.02,
	})
	return assemble([ashes, ...stones(random), ...logs(random)])
}

function buildFlames() {
	const random = createRandom(61)
	return assemble(
		FLAMES.flatMap(({ color, count, spread, height, radius }) =>
			Array.from({ length: count }, (_, index) => {
				const angle = ((index + random() * 0.6) / count) * 2 * Math.PI
				const tall = height * between(random, 0.75, 1.1)
				return paint(
					place(
						new ConeGeometry(radius, tall, 5),
						(flame) => {
							flame.position.set(
								Math.cos(angle) * spread,
								0.08 + tall / 2,
								Math.sin(angle) * spread,
							)
							// Flames lean towards the middle, where they meet.
							flame.rotation.set(
								-Math.sin(angle) * 0.2,
								random() * 3,
								Math.cos(angle) * 0.2,
							)
						},
						helper,
					),
					color,
					{ random, part: 0.03, face: 0.03 },
				)
			}),
		),
	)
}

// Flames give light, they do not receive any. Their light casts no shadow: a second shadow would
// cost six more drawings of the island.
function Flames() {
	const geometry = useMemo(buildFlames, [])
	const flames = useRef<Mesh>(null)
	const light = useRef<PointLight>(null)
	useMotion((time) => {
		const strength = flickerAt(time)
		// The flames move more than their light changes.
		flames.current?.scale.set(1, 1 + (strength - 1) * 3.5, 1)
		flames.current?.rotation.set(
			Math.sin(time * 2.7) * 0.04,
			Math.sin(time * 1.1) * 0.25,
			Math.sin(time * 3.4 + 1) * 0.04,
		)
		if (light.current) {
			light.current.intensity = FIRELIGHT_INTENSITY * strength
		}
	})
	return (
		<>
			<mesh ref={flames} geometry={geometry}>
				<meshBasicMaterial vertexColors />
			</mesh>
			<pointLight
				ref={light}
				position={[0, 0.75, 0]}
				color={FIRELIGHT}
				intensity={FIRELIGHT_INTENSITY}
				distance={7}
			/>
		</>
	)
}

export function Campfire({ isLit }: { isLit: boolean }) {
	const geometry = useMemo(buildCampfire, [])
	return (
		<group position={[CAMPFIRE.x, groundHeight(CAMPFIRE), CAMPFIRE.z]}>
			<mesh geometry={geometry} castShadow receiveShadow>
				<meshLambertMaterial vertexColors flatShading />
			</mesh>
			{isLit && <Flames />}
		</group>
	)
}
