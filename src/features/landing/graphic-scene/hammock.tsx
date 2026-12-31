import { useMemo } from "react"
import { BufferAttribute, BufferGeometry, DoubleSide, Vector3 } from "three"
import {
	assemble,
	createRandom,
	paint,
	pole,
} from "@/features/low-poly/low-poly"
import { HAMMOCK, PALM_TREES } from "./island-layout"
import { pointOnTrunk } from "./palm-tree"

const STRIPES = ["#d9533f", "#f7ead0", "#d9533f", "#f7ead0", "#d9533f"]
const ROPE = "#d8c39a"

const WIDTH = 0.74
const SAG = 0.52
// The cloth fills the middle; ropes hold it at both ends.
const CLOTH_START = 0.2
const CLOTH_END = 0.8
const SEGMENTS = 12

function buildHammock() {
	const [first, second] = HAMMOCK.between.map((index) => PALM_TREES[index])
	if (first === undefined || second === undefined) {
		throw new Error("The hammock hangs from a palm tree that does not exist.")
	}
	const random = createRandom(17)
	const from = pointOnTrunk(first, HAMMOCK.height)
	const to = pointOnTrunk(second, HAMMOCK.height)
	const across = new Vector3(to.z - from.z, 0, from.x - to.x).normalize()

	// "along" goes from one tree to the other, "side" from -1 to 1 across the cloth.
	const clothPoint = (along: number, side: number) => {
		const share = (along - CLOTH_START) / (CLOTH_END - CLOTH_START)
		const fullness = 0.35 + 0.65 * Math.sin(Math.PI * share)
		const point = from.clone().lerp(to, along)
		point.y -= SAG * 4 * along * (1 - along)
		point.y += 0.2 * side ** 2 * fullness
		return point.addScaledVector(across, (side * fullness * WIDTH) / 2)
	}

	const stripes = STRIPES.map((color, stripe) => {
		const left = (stripe / STRIPES.length) * 2 - 1
		const right = ((stripe + 1) / STRIPES.length) * 2 - 1
		const corners: Vector3[] = []
		for (let segment = 0; segment < SEGMENTS; segment += 1) {
			const length = (CLOTH_END - CLOTH_START) / SEGMENTS
			const start = CLOTH_START + segment * length
			const end = start + length
			const [a, b, c, d] = [
				clothPoint(start, left),
				clothPoint(end, left),
				clothPoint(end, right),
				clothPoint(start, right),
			] as const
			corners.push(a, b, c, a, c, d)
		}
		const geometry = new BufferGeometry()
		geometry.setAttribute(
			"position",
			new BufferAttribute(
				new Float32Array(corners.flatMap((corner) => corner.toArray())),
				3,
			),
		)
		return paint(geometry, color, { random, face: 0.012 })
	})
	const ropes = [-1, -0.33, 0.33, 1].flatMap((side) => [
		pole(random, from, clothPoint(CLOTH_START, side), 0.014, ROPE),
		pole(random, to, clothPoint(CLOTH_END, side), 0.014, ROPE),
	])
	const knots = [from, to].map((point) =>
		pole(
			random,
			point.clone().add(new Vector3(0, -0.06, 0)),
			point.clone().add(new Vector3(0, 0.06, 0)),
			0.21,
			ROPE,
		),
	)
	return assemble([...stripes, ...ropes, ...knots])
}

export function Hammock() {
	const geometry = useMemo(buildHammock, [])
	return (
		<mesh geometry={geometry} castShadow receiveShadow>
			<meshLambertMaterial vertexColors flatShading side={DoubleSide} />
		</mesh>
	)
}
