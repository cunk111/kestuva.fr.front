import { useMemo, useRef } from "react"
import {
	BufferAttribute,
	BufferGeometry,
	CylinderGeometry,
	DoubleSide,
	type Group,
	IcosahedronGeometry,
	type Mesh,
	Object3D,
	QuadraticBezierCurve3,
	Vector3,
} from "three"
import {
	alongSegment,
	assemble,
	between,
	createRandom,
	paint,
	place,
	type Random,
} from "@/features/low-poly/low-poly"
import { groundHeight, type PalmTreePlace } from "./island-layout"
import { useMotion } from "./scene-time"

const TRUNK_LIGHT = "#b8905f"
const TRUNK_DARK = "#9a734a"
const LEAF_COLORS = ["#5fae4b", "#6fbd55", "#4f9c46"]
const COCONUT = "#5a3a26"

const LEAVES = 9
const LEAF_SEGMENTS = 9

const helper = new Object3D()

// Rings that flare towards the top and overlap, as on a real palm trunk.
function trunk(random: Random, curve: QuadraticBezierCurve3, height: number) {
	const rings = Math.round(height * 3)
	return Array.from({ length: rings }, (_, index) => {
		const from = curve.getPoint(index / rings)
		const to = curve.getPoint((index + 1.12) / (rings + 0.12))
		const radius = 0.2 - 0.08 * (index / rings) + (index === 0 ? 0.015 : 0)
		const ring = new CylinderGeometry(
			radius * 1.08,
			radius * 0.86,
			from.distanceTo(to),
			8,
		)
		ring.applyMatrix4(alongSegment(from, to))
		return paint(ring, index % 2 === 0 ? TRUNK_LIGHT : TRUNK_DARK, {
			random,
			part: 0.02,
			face: 0.012,
		})
	})
}

// A leaf folded along its spine: it rises from the trunk, arches, then hangs. Its edges are cut
// into points, like the leaflets of a palm.
export function leaf(
	random: Random,
	length: number,
	droop: number,
	segments = LEAF_SEGMENTS,
) {
	const spine = (share: number) =>
		new Vector3(
			0,
			length * (0.42 * share - droop * share ** 2.3),
			length * (share * 0.98 - 0.16 * share ** 3),
		)
	const halfWidth = (share: number) =>
		0.27 * length ** 0.5 * Math.sin(Math.PI * Math.min(share + 0.07, 1) ** 0.72)

	const corners: Vector3[] = []
	for (let index = 0; index < segments; index += 1) {
		const start = index / segments
		const end = (index + 1) / segments
		const from = spine(start)
		const to = spine(end)
		for (const side of [-1, 1]) {
			const edge = (share: number, width: number) =>
				spine(share).add(new Vector3(side * width, -width * 0.55, 0))
			const near = edge(start + 0.02, halfWidth(start) * 0.74)
			const tip = edge(Math.min(end + 0.035, 1.02), halfWidth(end) * 1.12)
			corners.push(from, near, tip, from, tip, to)
		}
	}
	const geometry = new BufferGeometry()
	geometry.setAttribute(
		"position",
		new BufferAttribute(
			new Float32Array(corners.flatMap((corner) => corner.toArray())),
			3,
		),
	)
	const color = LEAF_COLORS[Math.floor(random() * LEAF_COLORS.length)]
	return paint(geometry, color ?? "#5fae4b", {
		random,
		part: 0.02,
		face: 0.018,
	})
}

function crown(random: Random, top: Vector3, height: number) {
	const leaves = Array.from({ length: LEAVES + 3 }, (_, index) => {
		const isInner = index >= LEAVES
		const length = (0.95 + height * 0.24) * between(random, 0.9, 1.1)
		return place(
			leaf(
				random,
				isInner ? length * 0.72 : length,
				isInner ? 0.42 : between(random, 0.72, 0.98),
			),
			(object) => {
				object.position.copy(top)
				object.rotation.y =
					(index / (isInner ? 3 : LEAVES)) * 2 * Math.PI +
					between(random, -0.16, 0.16)
			},
			helper,
		)
	})
	const coconuts = [0.4, 2.5, 4.4].map((angle) =>
		paint(
			place(
				new IcosahedronGeometry(0.115, 1),
				(object) => {
					object.position.set(
						top.x + Math.cos(angle) * 0.17,
						top.y - 0.15,
						top.z + Math.sin(angle) * 0.17,
					)
				},
				helper,
			),
			COCONUT,
			{ random, face: 0.02 },
		),
	)
	return [...leaves, ...coconuts]
}

function trunkCurve({ height, leanAngle, lean }: PalmTreePlace) {
	const x = Math.cos(leanAngle) * lean
	const z = Math.sin(leanAngle) * lean
	return new QuadraticBezierCurve3(
		new Vector3(0, -0.15, 0),
		new Vector3(x * 0.15, height * 0.55, z * 0.15),
		new Vector3(x, height, z),
	)
}

const TRUNK_SAMPLES = 40

// Where the trunk of a tree passes at a given height above its foot, in the scene.
export function pointOnTrunk(tree: PalmTreePlace, heightAboveFoot: number) {
	const points = trunkCurve(tree).getPoints(TRUNK_SAMPLES)
	const point =
		points.find(({ y }) => y >= heightAboveFoot) ?? new Vector3(0, 0, 0)
	return point.add(new Vector3(tree.x, groundHeight(tree), tree.z))
}

function buildPalmTree(tree: PalmTreePlace) {
	const { height, seed } = tree
	const random = createRandom(seed)
	const curve = trunkCurve(tree)
	return {
		trunk: assemble(trunk(random, curve, height)),
		// Built around the top of the trunk, the point it turns around in the wind.
		crown: assemble(crown(random, new Vector3(0, 0, 0), height)),
		top: curve.getPoint(1),
	}
}

export function PalmTree({ tree }: { tree: PalmTreePlace }) {
	const parts = useMemo(() => buildPalmTree(tree), [tree])
	const wholeTree = useRef<Group>(null)
	const leaves = useRef<Mesh>(null)
	useMotion((time) => {
		// Gusts pass from one tree to the next.
		const wind = Math.sin(time * 0.9 - tree.x * 0.5)
		const flutter = Math.sin(time * 2.1 + tree.seed)
		// The hammock hangs from two trunks, so these barely lean: the leaves do most of the moving.
		wholeTree.current?.rotation.set(0, 0, wind * 0.008)
		leaves.current?.rotation.set(
			flutter * 0.02,
			flutter * 0.025,
			wind * 0.05 - 0.02,
		)
	})
	return (
		<group ref={wholeTree} position={[tree.x, groundHeight(tree), tree.z]}>
			<mesh geometry={parts.trunk} castShadow receiveShadow>
				<meshLambertMaterial vertexColors flatShading side={DoubleSide} />
			</mesh>
			<mesh
				ref={leaves}
				geometry={parts.crown}
				position={parts.top}
				castShadow
				receiveShadow
			>
				<meshLambertMaterial vertexColors flatShading side={DoubleSide} />
			</mesh>
		</group>
	)
}
