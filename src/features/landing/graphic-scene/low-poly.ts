import {
	BoxGeometry,
	BufferAttribute,
	BufferGeometry,
	Color,
	CylinderGeometry,
	Matrix4,
	Object3D,
	Vector3,
} from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"

// Seeded, so the island is the same on every visit and in every screenshot.
export function createRandom(seed: number) {
	let state = seed
	return () => {
		state = (state * 16_807) % 2_147_483_647
		return (state - 1) / 2_147_483_646
	}
}

export type Random = () => number

export function between(random: Random, min: number, max: number) {
	return min + random() * (max - min)
}

// Gives a shape its colour, a little lighter or darker at random. "part" changes the whole shape
// (one plank among others), "face" changes each triangle (sand, leaves).
export function paint(
	geometry: BufferGeometry,
	color: string,
	{
		random,
		part = 0,
		face = 0,
	}: { random: Random; part?: number; face?: number },
) {
	const flat = geometry.index ? geometry.toNonIndexed() : geometry
	const count = flat.getAttribute("position").count
	const colors = new Float32Array(count * 3)
	const base = new Color(color).offsetHSL(0, 0, between(random, -part, part))
	const shade = new Color()
	for (let vertex = 0; vertex < count; vertex += 1) {
		if (vertex % 3 === 0) {
			shade.copy(base).offsetHSL(0, 0, between(random, -face, face))
		}
		shade.toArray(colors, vertex * 3)
	}
	flat.setAttribute("color", new BufferAttribute(colors, 3))
	return flat
}

// One mesh per object of the island keeps the number of draw calls low.
export function assemble(parts: readonly BufferGeometry[]) {
	const bare = parts.map((part) => {
		const geometry = new BufferGeometry()
		geometry.setAttribute("position", part.getAttribute("position"))
		geometry.setAttribute("color", part.getAttribute("color"))
		return geometry
	})
	const merged = mergeGeometries(bare)
	merged.computeVertexNormals()
	return merged
}

export function place(
	geometry: BufferGeometry,
	transform: (object: Object3D) => void,
	object: Object3D,
) {
	object.position.set(0, 0, 0)
	object.rotation.set(0, 0, 0)
	object.scale.set(1, 1, 1)
	transform(object)
	object.updateMatrix()
	return geometry.applyMatrix4(object.matrix)
}

const UP = new Vector3(0, 1, 0)

// Matrix that takes a shape built around the y axis and lays it from one point to another.
export function alongSegment(from: Vector3, to: Vector3) {
	const direction = to.clone().sub(from).normalize()
	const side = new Vector3()
		.crossVectors(
			Math.abs(direction.y) > 0.99 ? new Vector3(1, 0, 0) : UP,
			direction,
		)
		.normalize()
	const front = new Vector3().crossVectors(side, direction)
	return new Matrix4()
		.makeBasis(side, direction, front)
		.setPosition(from.clone().add(to).multiplyScalar(0.5))
}

const helper = new Object3D()

export function box(
	random: Random,
	[width, height, depth]: [number, number, number],
	color: string,
	transform: (object: Object3D) => void,
	part = 0.03,
) {
	const geometry = new BoxGeometry(width, height, depth)
	return paint(place(geometry, transform, helper), color, { random, part })
}

export function pole(
	random: Random,
	from: Vector3,
	to: Vector3,
	radius: number,
	color: string,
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
