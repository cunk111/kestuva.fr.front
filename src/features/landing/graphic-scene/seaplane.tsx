import { useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import {
	BufferAttribute,
	BufferGeometry,
	CylinderGeometry,
	DoubleSide,
	ExtrudeGeometry,
	type Group,
	type Mesh,
	Object3D,
	RingGeometry,
	Shape,
	Vector3,
} from "three"
import {
	assemble,
	box,
	createRandom,
	paint,
	place,
	pole,
	type Random,
} from "./low-poly"
import { seaplaneAt } from "./motion"
import { useQuoteLook } from "./quote-look"
import { useThemeMotion } from "./scene-time"
import { floatAt } from "./sea-waves"

// A flying boat: its hull sits on the water, a small float under each wing keeps it level, and its
// engine stands on struts above the wing. The nose points along z, and y = 0 is the waterline.

const RED = "#cf2f27"
const DARK_RED = "#8a2026"
const CREAM = "#f3e6c8"
const DARK = "#2c2529"
const GLASS = "#bfe0e6"

const helper = new Object3D()

// A cross-section of a rounded body, at a distance along its length.
type Section = { z: number; halfWidth: number; bottom: number; top: number }

const SIDES = 10

function pointOf({ z, halfWidth, bottom, top }: Section, side: number) {
	const angle = ((side + 0.5) / SIDES) * 2 * Math.PI
	return new Vector3(
		Math.sin(angle) * halfWidth,
		(bottom + top) / 2 + (Math.cos(angle) * (top - bottom)) / 2,
		z,
	)
}

// Joins the sections, from the nose to the tail. Both ends are so small that they need no cap.
function body(random: Random, sections: readonly Section[], color: string) {
	const corners = sections.slice(1).flatMap((back, index) => {
		const front = sections[index] ?? back
		return Array.from({ length: SIDES }, (_, side) => {
			const [a, b] = [pointOf(front, side), pointOf(front, side + 1)]
			const [c, d] = [pointOf(back, side), pointOf(back, side + 1)]
			return [a, b, c, b, d, c]
		}).flat()
	})
	const geometry = new BufferGeometry().setAttribute(
		"position",
		new BufferAttribute(
			new Float32Array(corners.flatMap((corner) => corner.toArray())),
			3,
		),
	)
	return paint(geometry, color, { random, face: 0.012 })
}

const HULL: readonly Section[] = [
	{ z: 1.66, halfWidth: 0.01, bottom: 0.17, top: 0.19 },
	{ z: 1.58, halfWidth: 0.2, bottom: 0, top: 0.36 },
	{ z: 1.32, halfWidth: 0.36, bottom: -0.14, top: 0.52 },
	{ z: 0.8, halfWidth: 0.43, bottom: -0.21, top: 0.61 },
	{ z: 0.1, halfWidth: 0.42, bottom: -0.2, top: 0.63 },
	{ z: -0.55, halfWidth: 0.33, bottom: -0.08, top: 0.57 },
	{ z: -1.15, halfWidth: 0.2, bottom: 0.12, top: 0.5 },
	{ z: -1.75, halfWidth: 0.09, bottom: 0.29, top: 0.46 },
	{ z: -2, halfWidth: 0.01, bottom: 0.37, top: 0.39 },
]

const ENGINE_HEIGHT = 1.6

const ENGINE: readonly Section[] = (
	[
		[0.78, 0.12],
		[0.7, 0.2],
		[0.4, 0.26],
		[-0.05, 0.25],
		[-0.4, 0.17],
		[-0.6, 0.01],
	] as const
).map(([z, radius]) => ({
	z,
	halfWidth: radius,
	bottom: ENGINE_HEIGHT - radius,
	top: ENGINE_HEIGHT + radius,
}))

const FLOAT: readonly Section[] = (
	[
		[0.72, 0.01, 0.12],
		[0.62, 0.1, 0.12],
		[0.35, 0.16, 0.08],
		[-0.05, 0.14, 0.09],
		[-0.45, 0.01, 0.15],
	] as const
).map(([z, radius, height]) => ({
	z,
	halfWidth: radius,
	bottom: height - radius,
	top: height + radius,
}))

// A flat shape with some thickness, centred on 0.
function slab(points: readonly (readonly [number, number])[], depth: number) {
	const shape = new Shape()
	points.forEach(([x, y], index) => {
		if (index === 0) {
			shape.moveTo(x, y)
		} else {
			shape.lineTo(x, y)
		}
	})
	shape.closePath()
	return new ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(
		0,
		0,
		-depth / 2,
	)
}

// Lies flat: its points are distances to the left (x) and towards the nose (z).
function flat(
	random: Random,
	points: readonly (readonly [number, number])[],
	depth: number,
	height: number,
	color: string,
) {
	const geometry = slab(points, depth)
		.rotateX(Math.PI / 2)
		.translate(0, height, 0)
	return paint(geometry, color, { random, face: 0.012 })
}

// Stands upright in the middle of the seaplane: its points are distances towards the nose (z) and
// upwards (y).
function upright(
	random: Random,
	points: readonly (readonly [number, number])[],
	depth: number,
	color: string,
) {
	const geometry = slab(points, depth).rotateY(-Math.PI / 2)
	return paint(geometry, color, { random, face: 0.012 })
}

const WING_HEIGHT = 1.12
const FLOAT_DISTANCE = 1.62

// The same line of points on both sides, to make a shape with two equal halves.
function mirrored(points: readonly (readonly [number, number])[]) {
	return [
		...points,
		...points.map(([x, z]) => [-x, z] as const).reverse(),
	] as const
}

function wing(random: Random) {
	const stripes = [-1, 1].map((side) =>
		flat(
			random,
			[
				[side * 1.86, 0.62],
				[side * 2.04, 0.58],
				[side * 2.04, -0.06],
				[side * 1.86, -0.09],
			],
			0.13,
			WING_HEIGHT,
			CREAM,
		),
	)
	return [
		flat(
			random,
			mirrored([
				[0.6, 0.68],
				[1.7, 0.64],
				[2.2, 0.54],
				[2.42, 0.34],
				[2.38, 0.12],
				[2.1, -0.06],
				[0.6, -0.14],
			]),
			0.11,
			WING_HEIGHT,
			RED,
		),
		...stripes,
	]
}

function tail(random: Random) {
	return [
		upright(
			random,
			[
				[-1.3, 0.42],
				[-1.52, 0.96],
				[-2.12, 0.96],
				[-2.12, 0.42],
			],
			0.08,
			RED,
		),
		upright(
			random,
			[
				[-1.52, 0.96],
				[-1.68, 1.2],
				[-1.88, 1.29],
				[-2.04, 1.2],
				[-2.12, 0.96],
			],
			0.08,
			CREAM,
		),
		flat(
			random,
			mirrored([
				[0.3, -1.46],
				[0.74, -1.6],
				[0.84, -1.76],
				[0.74, -1.94],
				[0.3, -1.98],
			]),
			0.07,
			0.5,
			RED,
		),
	]
}

function struts(random: Random) {
	return ([-1, 1] as const).flatMap((side) => [
		// From the hull to the engine, through the wing.
		...[0.55, 0.02].map((z) =>
			pole(
				random,
				new Vector3(side * 0.24, 0.5, z),
				new Vector3(side * 0.13, ENGINE_HEIGHT - 0.16, z),
				0.055,
				DARK_RED,
			),
		),
		// From the wing to its float.
		...[0.42, 0.06].map((z) =>
			pole(
				random,
				new Vector3(side * FLOAT_DISTANCE, 0.18, z),
				new Vector3(side * FLOAT_DISTANCE, WING_HEIGHT, z),
				0.03,
				DARK_RED,
			),
		),
		// A long brace holds each side of the wing.
		pole(
			random,
			new Vector3(side * 0.36, 0.42, 0.25),
			new Vector3(side * 1.3, WING_HEIGHT, 0.25),
			0.028,
			DARK_RED,
		),
		// The exhaust pipes, along the engine.
		pole(
			random,
			new Vector3(side * 0.24, ENGINE_HEIGHT + 0.1, 0.42),
			new Vector3(side * 0.2, ENGINE_HEIGHT + 0.12, -0.5),
			0.04,
			DARK,
		),
	])
}

function cockpit(random: Random) {
	return [
		paint(
			place(
				new CylinderGeometry(0.2, 0.2, 0.06, 9),
				(hole) => {
					hole.position.set(0, 0.59, -0.42)
					hole.rotation.x = -0.09
					hole.scale.z = 1.25
				},
				helper,
			),
			DARK,
			{ random },
		),
		box(random, [0.34, 0.2, 0.03], GLASS, (windscreen) => {
			windscreen.position.set(0, 0.7, -0.16)
			windscreen.rotation.x = -0.5
		}),
	]
}

const PROPELLER_PLACE = 0.86

function buildSeaplane() {
	const random = createRandom(47)
	const floats = [-1, 1].map((side) =>
		body(random, FLOAT, RED).translate(side * FLOAT_DISTANCE, 0, 0),
	)
	// The pointed cap in the middle of the propeller.
	const cap = paint(
		new CylinderGeometry(0.01, 0.13, 0.3, 9)
			.rotateX(Math.PI / 2)
			.translate(0, ENGINE_HEIGHT, PROPELLER_PLACE + 0.06),
		CREAM,
		{ random },
	)
	return assemble([
		body(random, HULL, RED),
		body(random, ENGINE, RED),
		...floats,
		...wing(random),
		...tail(random),
		...struts(random),
		...cockpit(random),
		cap,
	])
}

const PROPELLER_RADIUS = 0.8

// A propeller that spins is a soft disc, stronger towards its edge. Blades drawn one by one would
// flicker (WCAG 2.3.1).
function buildPropeller() {
	const geometry = new RingGeometry(0.12, PROPELLER_RADIUS, 28, 3)
	const position = geometry.getAttribute("position")
	const colors = Array.from({ length: position.count }, (_, vertex) => {
		const share =
			Math.hypot(position.getX(vertex), position.getY(vertex)) /
			PROPELLER_RADIUS
		return [1, 1, 1, 0.12 + 0.3 * share ** 2]
	})
	return geometry.setAttribute(
		"color",
		new BufferAttribute(new Float32Array(colors.flat()), 4),
	)
}

// The same propeller once it has stopped: two blades, a little askew.
function buildBlades() {
	const random = createRandom(11)
	return box(random, [0.13, 2 * PROPELLER_RADIUS, 0.04], DARK, (blades) => {
		blades.rotation.z = 0.5
	})
}

// It casts no shadow: the sea shows none, so a shadow would appear and vanish at the shore.
export function Seaplane({ waveHeight }: { waveHeight: number }) {
	const geometry = useMemo(buildSeaplane, [])
	const propeller = useMemo(buildPropeller, [])
	const blades = useMemo(buildBlades, [])
	const seaplane = useRef<Group>(null)
	const spinning = useRef<Mesh>(null)
	const stopped = useRef<Mesh>(null)
	const { seaplaneDistance, seaplaneHeight } = useQuoteLook()
	// While paused, a picture is drawn only when asked for.
	const invalidate = useThree((state) => state.invalidate)
	// biome-ignore lint/correctness/useExhaustiveDependencies: another circle needs a new picture.
	useEffect(() => invalidate(), [seaplaneDistance, seaplaneHeight, invalidate])
	useThemeMotion((theme, time, viewAngle, sceneTime) => {
		if (!seaplane.current || !spinning.current || !stopped.current) {
			return
		}
		const place = seaplaneAt(
			theme,
			time,
			viewAngle,
			seaplaneDistance,
			seaplaneHeight,
		)
		const { afloat, isEngineRunning } = place
		const water =
			afloat > 0
				? floatAt(place, sceneTime, waveHeight)
				: { y: 0, pitch: 0, bank: 0 }
		seaplane.current.position.set(place.x, place.y + afloat * water.y, place.z)
		seaplane.current.rotation.set(
			-(place.pitch + afloat * water.pitch),
			place.heading,
			-(place.bank + afloat * water.bank),
			"YXZ",
		)
		spinning.current.visible = isEngineRunning
		stopped.current.visible = !isEngineRunning
	})
	return (
		<group ref={seaplane}>
			<mesh geometry={geometry}>
				<meshLambertMaterial vertexColors flatShading side={DoubleSide} />
			</mesh>
			<mesh
				ref={stopped}
				geometry={blades}
				position={[0, ENGINE_HEIGHT, PROPELLER_PLACE]}
			>
				<meshLambertMaterial vertexColors flatShading />
			</mesh>
			<mesh
				ref={spinning}
				geometry={propeller}
				position={[0, ENGINE_HEIGHT, PROPELLER_PLACE]}
			>
				<meshBasicMaterial
					color={CREAM}
					vertexColors
					transparent
					depthWrite={false}
					side={DoubleSide}
				/>
			</mesh>
		</group>
	)
}
