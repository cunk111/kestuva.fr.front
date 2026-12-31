import { useMemo, useRef } from "react"
import { DoubleSide, type Mesh, Object3D } from "three"
import {
	assemble,
	between,
	createRandom,
	place,
} from "@/features/low-poly/low-poly"
import { type BUSHES, groundHeight } from "./island-layout"
import { leaf } from "./palm-tree"
import { useMotion } from "./scene-time"

type BushPlace = (typeof BUSHES)[number]

const OUTER_LEAVES = 8
const INNER_LEAVES = 4
// Fewer than for a palm tree: these leaves are half as long.
const SEGMENTS = 5

const helper = new Object3D()

function buildBush({ size, seed }: BushPlace) {
	const random = createRandom(seed)
	const ring = (count: number, length: number, droop: number, tilt: number) =>
		Array.from({ length: count }, (_, index) =>
			place(
				leaf(random, length * between(random, 0.85, 1.15), droop, SEGMENTS),
				(object) => {
					object.rotation.order = "YXZ"
					object.rotation.y =
						(index / count) * 2 * Math.PI + between(random, -0.25, 0.25)
					object.rotation.x = -tilt + between(random, -0.1, 0.1)
				},
				helper,
			),
		)
	return assemble([
		...ring(OUTER_LEAVES, size, 0.5, 0.15),
		...ring(INNER_LEAVES, size * 0.85, 0.35, 0.75),
	])
}

export function Bush({ bush }: { bush: BushPlace }) {
	const geometry = useMemo(() => buildBush(bush), [bush])
	const leaves = useRef<Mesh>(null)
	useMotion((time) => {
		// The gusts are those of the palm trees, but weaker so close to the ground.
		const wind = Math.sin(time * 0.9 - bush.x * 0.5)
		const flutter = Math.sin(time * 2.1 + bush.seed)
		leaves.current?.rotation.set(flutter * 0.015, 0, wind * 0.03)
	})
	return (
		<mesh
			ref={leaves}
			geometry={geometry}
			position={[bush.x, groundHeight(bush) - 0.03, bush.z]}
			castShadow
			receiveShadow
		>
			<meshLambertMaterial vertexColors flatShading side={DoubleSide} />
		</mesh>
	)
}
