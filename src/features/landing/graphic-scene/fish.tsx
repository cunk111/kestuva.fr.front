import { useMemo, useRef } from "react"
import {
	BufferAttribute,
	BufferGeometry,
	DoubleSide,
	IcosahedronGeometry,
	type Mesh,
	type MeshBasicMaterial,
	Object3D,
	RingGeometry,
} from "three"
import {
	assemble,
	createRandom,
	paint,
	place,
	type Random,
} from "@/features/low-poly/low-poly"
import { LAKE_LEVEL } from "./island-layout"
import { FISH, fishJumpAt } from "./motion"
import { useMotion } from "./scene-time"

// Larger than life, so that they show on a phone (plan 004, D6). The nose points along z.

const RED = "#e23a26"
const FIN_RED = "#b3221f"
const WHITE = "#fff6ea"
const DARK = "#231a1c"

const helper = new Object3D()

// Flat triangles, standing upright in the middle of the fish: each point is a distance towards the
// nose (z) and upwards (y).
function fin(
	random: Random,
	triangles: readonly (readonly [number, number])[],
) {
	const geometry = new BufferGeometry().setAttribute(
		"position",
		new BufferAttribute(
			new Float32Array(triangles.flatMap(([z, y]) => [0, y, z])),
			3,
		),
	)
	return paint(geometry, FIN_RED, { random, face: 0.03 })
}

function buildFish() {
	const random = createRandom(29)
	const body = paint(
		place(
			new IcosahedronGeometry(1, 1),
			(shape) => {
				shape.scale.set(0.13, 0.19, 0.34)
				shape.position.z = 0.06
			},
			helper,
		),
		RED,
		{ random, face: 0.03 },
	)
	const eyes = [-1, 1].flatMap((side) =>
		(
			[
				[0.045, 0.095, WHITE],
				[0.026, 0.115, DARK],
			] as const
		).map(([size, out, color]) =>
			paint(
				place(
					new IcosahedronGeometry(size, 0),
					(eye) => eye.position.set(side * out, 0.05, 0.24),
					helper,
				),
				color,
				{ random },
			),
		),
	)
	return assemble([
		body,
		...eyes,
		// The tail, in two halves.
		fin(random, [
			[-0.22, 0],
			[-0.5, 0.2],
			[-0.4, 0],
			[-0.22, 0],
			[-0.4, 0],
			[-0.5, -0.2],
		]),
		// The fin on its back, and the one under it.
		fin(random, [
			[0.16, 0.16],
			[-0.12, 0.3],
			[-0.14, 0.12],
			[0.08, -0.16],
			[-0.12, -0.27],
			[-0.12, -0.12],
		]),
	])
}

const RING_START = 0.12
const RING_END = 0.75
// Just above the water, or the two would flicker into one another.
const ABOVE_THE_WATER = 0.02

function JumpingFish({ index }: { index: number }) {
	const geometry = useMemo(buildFish, [])
	const ringGeometry = useMemo(
		() => new RingGeometry(0.8, 1, 20).rotateX(-Math.PI / 2),
		[],
	)
	const fish = useRef<Mesh>(null)
	const ring = useRef<Mesh>(null)
	const ringMaterial = useRef<MeshBasicMaterial>(null)
	useMotion((time) => {
		if (!fish.current || !ring.current || !ringMaterial.current) {
			return
		}
		const { x, y, z, heading, pitch, ripple } = fishJumpAt(index, time)
		// Part of it still shows when its middle is just under the water.
		fish.current.visible = y > LAKE_LEVEL - 0.4
		fish.current.position.set(x, y, z)
		fish.current.rotation.set(-pitch, heading, 0, "YXZ")

		ring.current.visible = ripple > 0
		ring.current.position.set(x, LAKE_LEVEL + ABOVE_THE_WATER, z)
		ring.current.scale.setScalar(
			RING_START + (RING_END - RING_START) * Math.sqrt(ripple),
		)
		ringMaterial.current.opacity = 0.9 * (1 - ripple)
	})
	return (
		<>
			<mesh ref={fish} geometry={geometry}>
				<meshLambertMaterial vertexColors flatShading side={DoubleSide} />
			</mesh>
			<mesh ref={ring} geometry={ringGeometry}>
				<meshBasicMaterial
					ref={ringMaterial}
					color={WHITE}
					transparent
					depthWrite={false}
				/>
			</mesh>
		</>
	)
}

export function Fish() {
	return Array.from({ length: FISH }, (_, index) => index).map((index) => (
		<JumpingFish key={index} index={index} />
	))
}
