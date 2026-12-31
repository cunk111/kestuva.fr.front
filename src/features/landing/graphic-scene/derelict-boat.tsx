import { useMemo } from "react"
import { BufferAttribute, BufferGeometry, DoubleSide, Vector3 } from "three"
import {
	assemble,
	between,
	box,
	createRandom,
	paint,
	pole,
	type Random,
} from "@/features/low-poly/low-poly"
import { DERELICT_BOAT } from "./island-layout"

const { length: LENGTH } = DERELICT_BOAT
const HALF_WIDTH = 0.64
const HEIGHT = 0.62

const OLD_WOOD = "#a08463"
const RIB_WOOD = "#63503f"

const ROWS = 4
const SECTIONS = 6

// Planks that the sea has taken, for each side: the row, from the keel up, then the sections.
const MISSING: Record<-1 | 1, readonly (readonly [number, number])[]> = {
	[-1]: [
		[3, 2],
		[2, 2],
	],
	1: [
		[3, 1],
		[3, 3],
		[2, 3],
		[3, 4],
	],
}

const isMissing = (side: -1 | 1, row: number, section: number) =>
	MISSING[side].some(
		([missingRow, missingSection]) =>
			missingRow === row && missingSection === section,
	)

// A point of the hull. "along" goes from the stern (0) to the bow (1), and "up" from the keel (0)
// to the edge of the boat (1).
function onHull(side: -1 | 1, along: number, up: number, inside = 1) {
	const width = HALF_WIDTH * (1 - 0.25 * (1 - along) ** 2) * (1 - along ** 3.5)
	const edge = HEIGHT + 0.55 * (along - 0.4) ** 2
	const turn = (up * Math.PI) / 2
	return new Vector3(
		side * width * Math.sin(turn) ** 0.85 * inside,
		edge * (1 - Math.cos(turn)) + (1 - inside) * 0.3,
		(along - 0.5) * LENGTH,
	)
}

function plank(random: Random, corners: readonly Vector3[]) {
	const [a, b, c, d] = corners
	if (!(a && b && c && d)) {
		throw new Error("A plank has four corners.")
	}
	const geometry = new BufferGeometry().setAttribute(
		"position",
		new BufferAttribute(
			new Float32Array([a, b, c, a, c, d].flatMap((point) => point.toArray())),
			3,
		),
	)
	return paint(geometry, OLD_WOOD, { random, part: 0.05 })
}

function planks(random: Random) {
	return ([-1, 1] as const).flatMap((side) =>
		Array.from({ length: ROWS }, (_, row) =>
			Array.from({ length: SECTIONS }, (_, section) => section)
				.filter((section) => !isMissing(side, row, section))
				.map((section) => {
					// A plank next to a hole ends unevenly, as if it had snapped.
					const start =
						section / SECTIONS +
						(isMissing(side, row, section - 1) ? between(random, 0, 0.07) : 0)
					const end =
						(section + 1) / SECTIONS -
						(isMissing(side, row, section + 1) ? between(random, 0, 0.07) : 0)
					const low = (row + 0.03) / ROWS
					const high = (row + 0.95) / ROWS
					return plank(random, [
						onHull(side, start, low),
						onHull(side, end, low),
						onHull(side, end, high),
						onHull(side, start, high),
					])
				}),
		).flat(),
	)
}

function stern(random: Random) {
	const rows = [0, 1, 2]
	return rows.map((row) =>
		plank(random, [
			onHull(-1, 0, (row + 0.05) / ROWS),
			onHull(1, 0, (row + 0.05) / ROWS),
			onHull(1, 0, (row + 0.95) / ROWS),
			onHull(-1, 0, (row + 0.95) / ROWS),
		]),
	)
}

function skeleton(random: Random) {
	const steps = [0, 0.35, 0.68, 1.08]
	const ribs = [0.17, 0.34, 0.5, 0.67, 0.83].flatMap((along) =>
		([-1, 1] as const).flatMap((side) =>
			steps
				.slice(1)
				.map((up, index) =>
					pole(
						random,
						onHull(side, along, steps[index] ?? 0, 0.95),
						onHull(side, along, up, 0.95),
						0.03,
						RIB_WOOD,
					),
				),
		),
	)
	const bow = onHull(1, 1, 1)
	return [
		...ribs,
		pole(
			random,
			new Vector3(0, -0.02, -LENGTH / 2),
			new Vector3(0, 0, LENGTH / 2),
			0.05,
			RIB_WOOD,
		),
		pole(
			random,
			new Vector3(0, -0.02, LENGTH / 2 - 0.02),
			new Vector3(0, bow.y + 0.14, LENGTH / 2 + 0.08),
			0.05,
			RIB_WOOD,
		),
		// The one bench that is left.
		box(random, [HALF_WIDTH * 1.75, 0.045, 0.2], OLD_WOOD, (bench) => {
			bench.position.set(0, 0.34, -LENGTH * 0.2)
			bench.rotation.z = 0.05
		}),
	]
}

function buildBoat() {
	const random = createRandom(73)
	return assemble([...planks(random), ...stern(random), ...skeleton(random)])
}

// Its bow is on the sand and its stern in the water. It leans on one side, as boats do on land.
export function DerelictBoat() {
	const geometry = useMemo(buildBoat, [])
	return (
		<mesh
			geometry={geometry}
			position={[DERELICT_BOAT.x, 0.17, DERELICT_BOAT.z]}
			rotation={[-0.2, DERELICT_BOAT.rotation, 0.16, "YXZ"]}
			castShadow
			receiveShadow
		>
			<meshLambertMaterial vertexColors flatShading side={DoubleSide} />
		</mesh>
	)
}
