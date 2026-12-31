import { useMemo, useRef } from "react"
import {
	BufferAttribute,
	BufferGeometry,
	ConeGeometry,
	DoubleSide,
	type Group,
	IcosahedronGeometry,
	type Mesh,
	Object3D,
} from "three"
import {
	assemble,
	createRandom,
	paint,
	place,
	type Random,
} from "@/features/low-poly/low-poly"
import { parrotAt } from "./motion"
import { useThemeMotion } from "./scene-time"

// Larger than life, so that it shows on a phone. The beak points along z.

const RED = "#dd2c22"
const BLUE = "#2166c4"
const YELLOW = "#f7c531"
const WHITE = "#fff6ea"
const DARK = "#231a1c"

const helper = new Object3D()

type FlatPoint = readonly [number, number]

// A flat strip of feathers, between two lines of points: distances to the side (x) and towards the
// beak (z).
function feathers(
	random: Random,
	front: readonly FlatPoint[],
	back: readonly FlatPoint[],
	color: string,
) {
	const corners = front.slice(1).flatMap((next, index) => {
		const [start, across] = [front[index], back[index]]
		const nextAcross = back[index + 1]
		if (!(start && across && nextAcross)) {
			throw new Error("The two lines of a strip need as many points.")
		}
		return [start, across, next, next, across, nextAcross]
	})
	const geometry = new BufferGeometry().setAttribute(
		"position",
		new BufferAttribute(
			new Float32Array(corners.flatMap(([x, z]) => [x, 0, z])),
			3,
		),
	)
	return paint(geometry, color, { random, face: 0.03 })
}

function ball(
	random: Random,
	color: string,
	[width, height, length]: readonly [number, number, number],
	[x, y, z]: readonly [number, number, number],
	detail = 1,
) {
	return paint(
		place(
			new IcosahedronGeometry(1, detail),
			(shape) => {
				shape.scale.set(width, height, length)
				shape.position.set(x, y, z)
			},
			helper,
		),
		color,
		{ random, face: 0.03 },
	)
}

function buildBody() {
	const random = createRandom(53)
	const beak = paint(
		place(
			new ConeGeometry(0.075, 0.2, 5),
			(shape) => {
				shape.position.set(0, 0.05, 0.47)
				// Hooked: it points forwards and down.
				shape.rotation.x = Math.PI / 2 + 0.55
			},
			helper,
		),
		DARK,
		{ random },
	)
	const eyes = [-1, 1].flatMap((side) => [
		ball(random, WHITE, [0.03, 0.06, 0.07], [side * 0.12, 0.11, 0.34], 0),
		ball(random, DARK, [0.03, 0.03, 0.03], [side * 0.145, 0.12, 0.35], 0),
	])
	return assemble([
		ball(random, RED, [0.15, 0.16, 0.34], [0, 0, 0]),
		ball(random, RED, [0.14, 0.15, 0.16], [0, 0.09, 0.31]),
		beak,
		...eyes,
		// The long tail: red in the middle, blue on both sides.
		feathers(
			random,
			[
				[-0.12, -0.2],
				[0, -0.2],
				[0.12, -0.2],
			],
			[
				[-0.1, -0.72],
				[0, -0.95],
				[0.1, -0.72],
			],
			RED,
		),
		...[-1, 1].map((side) =>
			feathers(
				random,
				[
					[side * 0.12, -0.2],
					[side * 0.1, -0.72],
				],
				[
					[side * 0.1, -0.2],
					[side * 0.2, -0.62],
				],
				BLUE,
			),
		),
	])
}

// Red at the shoulder, then yellow, then blue at the back and at the tip.
function buildWing(side: -1 | 1) {
	const random = createRandom(67)
	const line = (points: readonly FlatPoint[]) =>
		points.map(([x, z]) => [side * x, z] as const)
	const front = line([
		[0, 0.17],
		[0.36, 0.23],
		[0.66, 0.1],
	])
	const redEnd = line([
		[0, 0.03],
		[0.36, 0.09],
		[0.7, 0.02],
	])
	const yellowEnd = line([
		[0, -0.09],
		[0.36, -0.05],
		[0.76, -0.1],
	])
	const back = line([
		[0, -0.22],
		[0.36, -0.26],
		[0.86, -0.27],
	])
	return assemble([
		feathers(random, front, redEnd, RED),
		feathers(random, redEnd, yellowEnd, YELLOW),
		feathers(random, yellowEnd, back, BLUE),
	])
}

// How far back a folded wing points.
const FOLDED = 1.35

// It casts no shadow, like the seaplane.
export function Parrot() {
	const body = useMemo(buildBody, [])
	const leftWing = useMemo(() => buildWing(1), [])
	const rightWing = useMemo(() => buildWing(-1), [])
	const parrot = useRef<Group>(null)
	const left = useRef<Mesh>(null)
	const right = useRef<Mesh>(null)
	useThemeMotion((theme, time, viewAngle) => {
		if (!parrot.current || !left.current || !right.current) {
			return
		}
		const place = parrotAt(theme, time, viewAngle)
		parrot.current.visible = place !== undefined
		if (place === undefined) {
			return
		}
		const { x, y, z, heading, pitch, bank, flap, spread } = place
		parrot.current.position.set(x, y, z)
		parrot.current.rotation.set(-pitch, heading, -bank, "YXZ")
		const fold = FOLDED * (1 - spread)
		left.current.rotation.set(0, fold, flap * spread, "YZX")
		right.current.rotation.set(0, -fold, -flap * spread, "YZX")
	})
	return (
		<group ref={parrot}>
			<mesh geometry={body}>
				<meshLambertMaterial vertexColors flatShading side={DoubleSide} />
			</mesh>
			<mesh ref={left} geometry={leftWing} position={[0.1, 0.07, 0.05]}>
				<meshLambertMaterial vertexColors flatShading side={DoubleSide} />
			</mesh>
			<mesh ref={right} geometry={rightWing} position={[-0.1, 0.07, 0.05]}>
				<meshLambertMaterial vertexColors flatShading side={DoubleSide} />
			</mesh>
		</group>
	)
}
