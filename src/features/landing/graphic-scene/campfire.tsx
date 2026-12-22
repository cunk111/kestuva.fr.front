import { useMemo } from "react"
import {
	CylinderGeometry,
	DodecahedronGeometry,
	Object3D,
	Vector3,
} from "three"
import { CAMPFIRE, groundHeight } from "./island-layout"
import {
	assemble,
	between,
	createRandom,
	paint,
	place,
	pole,
	type Random,
} from "./low-poly"

const STONE = "#9a9794"
const ASH = "#57504b"
const LOG = "#7d5535"
const CHARRED = "#3a2e29"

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

// Out by day. It burns at Dusk, with 001-T8.
export function Campfire() {
	const geometry = useMemo(buildCampfire, [])
	return (
		<mesh
			geometry={geometry}
			position={[CAMPFIRE.x, groundHeight(CAMPFIRE), CAMPFIRE.z]}
			castShadow
			receiveShadow
		>
			<meshLambertMaterial vertexColors flatShading />
		</mesh>
	)
}
