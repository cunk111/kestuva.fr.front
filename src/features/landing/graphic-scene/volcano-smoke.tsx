import { useMemo, useRef } from "react"
import {
	BufferAttribute,
	IcosahedronGeometry,
	type Mesh,
	type MeshBasicMaterial,
	Vector3,
} from "three"
import { VOLCANO } from "./island-layout"
import { SMOKE_PUFFS, smokePuffAt } from "./motion"
import { useMotion } from "./scene-time"
import { LAVA_HEIGHT } from "./volcano-shape"

const LIFE_SECONDS = 13

// Four lumps around the middle make a puff about one unit in radius, like a small cloud.
const LUMPS = [
	{ centre: new Vector3(0.42, 0.02, 0.12), size: 0.55 },
	{ centre: new Vector3(-0.36, -0.12, 0.34), size: 0.5 },
	{ centre: new Vector3(-0.14, 0.02, -0.44), size: 0.54 },
	{ centre: new Vector3(-0.02, 0.36, 0.02), size: 0.5 },
] as const

const LIGHT = new Vector3(-0.5, 0.8, 0.35).normalize()

// How far the lumps reach from the middle of the puff, in one direction.
function reach(direction: Vector3) {
	return Math.max(
		...LUMPS.map(({ centre, size }) => {
			const along = centre.dot(direction)
			const inside = size ** 2 - centre.lengthSq() + along ** 2
			return inside > 0 ? along + Math.sqrt(inside) : 0
		}),
		0.3,
	)
}

// One skin around all the lumps: with separate balls, one would show through the other. It has its
// own shading, because the light of the lava would leave hard orange stains on it.
function buildPuff() {
	const geometry = new IcosahedronGeometry(1, 2)
	const position = geometry.getAttribute("position")
	const point = new Vector3()
	for (let vertex = 0; vertex < position.count; vertex += 1) {
		point.fromBufferAttribute(position, vertex).normalize()
		point.multiplyScalar(reach(point))
		position.setXYZ(vertex, point.x, point.y, point.z)
	}
	geometry.computeVertexNormals()
	const normals = geometry.getAttribute("normal")
	const colors = Array.from({ length: normals.count }, (_, vertex) => {
		const light =
			0.82 + 0.18 * point.fromBufferAttribute(normals, vertex).dot(LIGHT)
		return [light, light, light]
	})
	return geometry.setAttribute(
		"color",
		new BufferAttribute(new Float32Array(colors.flat()), 3),
	)
}

function Puff({ index, color }: { index: number; color: string }) {
	const geometry = useMemo(buildPuff, [])
	const puff = useRef<Mesh>(null)
	const material = useRef<MeshBasicMaterial>(null)
	useMotion((time) => {
		if (!puff.current || !material.current) {
			return
		}
		// They leave the crater one after the other.
		const lives = time / LIFE_SECONDS + index / SMOKE_PUFFS
		const { up, drift, size, opacity } = smokePuffAt(lives % 1)
		puff.current.position.set(drift, up, drift * 0.3)
		puff.current.scale.setScalar(size)
		puff.current.rotation.y = index * 2 + lives * 0.5
		material.current.opacity = opacity
	})
	return (
		<mesh ref={puff} geometry={geometry}>
			<meshBasicMaterial
				ref={material}
				color={color}
				vertexColors
				transparent
			/>
		</mesh>
	)
}

// A little smoke above the crater. It casts no shadow.
export function VolcanoSmoke({ color }: { color: string }) {
	return (
		<group position={[VOLCANO.x, LAVA_HEIGHT, VOLCANO.z]}>
			{Array.from({ length: SMOKE_PUFFS }, (_, index) => index).map((index) => (
				<Puff key={index} index={index} color={color} />
			))}
		</group>
	)
}
