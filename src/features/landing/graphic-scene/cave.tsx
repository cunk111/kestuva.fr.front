import { useMemo } from "react"
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	DoubleSide,
	MathUtils,
} from "three"
import { VOLCANO } from "./island-layout"
import { between, createRandom } from "./low-poly"
import { ROCK_AT_FOOT, ROCK_AT_TOP } from "./volcano"
import { type Facet, GROOVE_ANGLE, type Point } from "./volcano-shape"
import { SPRING_HEIGHT } from "./waterfall-shape"

const DARKNESS = "#080505"

// The arch of the opening and the rock around it, from one foot to the other, seen from outside:
// distances to the right of the waterfall and above its spring. Uneven, like broken rock.
const OPENING = [
	[-0.42, -0.4],
	[-0.44, 0.3],
	[-0.24, 0.68],
	[0.08, 0.8],
	[0.32, 0.6],
	[0.44, 0.24],
	[0.42, -0.4],
] as const
const SURROUND = [
	[-0.82, -0.6],
	[-0.78, 0.46],
	[-0.44, 1.02],
	[0.1, 1.24],
	[0.56, 0.94],
	[0.8, 0.36],
	[0.8, -0.6],
] as const

// Distances from the axis of the volcano, at the height of the spring.
const FRONT = 2.32
const BACK = 1.2
// In front of where the water starts, so that it appears at the lip of the cave.
const DARK_WALL = 2.06
// The front leans back as it rises, like the slope.
const LEAN = 0.2

function pointAt(right: number, up: number, away: number): Point {
	const distance = away - up * LEAN
	const { sin, cos } = Math
	return {
		x: VOLCANO.x + cos(GROOVE_ANGLE) * distance + sin(GROOVE_ANGLE) * right,
		y: SPRING_HEIGHT + up,
		z: VOLCANO.z + sin(GROOVE_ANGLE) * distance - cos(GROOVE_ANGLE) * right,
	}
}

// The band between two lines that have as many points.
function band(one: readonly Point[], other: readonly Point[]): Facet[] {
	return one.slice(1).flatMap((next, index): Facet[] => {
		const start = one[index]
		const across = other[index]
		const nextAcross = other[index + 1]
		if (!(start && across && nextAcross)) {
			throw new Error("The two lines of a band need as many points.")
		}
		return [
			[start, across, next],
			[next, across, nextAcross],
		]
	})
}

function geometryOf(facets: readonly Facet[]) {
	return new BufferGeometry().setAttribute(
		"position",
		new BufferAttribute(
			new Float32Array(
				facets.flatMap((facet) => facet.flatMap(({ x, y, z }) => [x, y, z])),
			),
			3,
		),
	)
}

function buildCave() {
	const random = createRandom(63)
	const opening = OPENING.map(([right, up]) => pointAt(right, up, FRONT))
	const surround = SURROUND.map(([right, up]) =>
		pointAt(right, up, FRONT - between(random, 0.02, 0.2)),
	)
	const buried = SURROUND.map(([right, up]) =>
		pointAt(right * 1.1, up * 1.1, BACK),
	)

	const rockFacets = [...band(opening, surround), ...band(surround, buried)]
	const share = MathUtils.clamp(SPRING_HEIGHT / VOLCANO.topHeight, 0, 1)
	const color = new Color()
	const rock = geometryOf(rockFacets).setAttribute(
		"color",
		new BufferAttribute(
			new Float32Array(
				rockFacets.flatMap((facet) => {
					color
						.lerpColors(ROCK_AT_FOOT, ROCK_AT_TOP, share)
						.offsetHSL(0, 0, between(random, -0.025, 0.025))
					return facet.flatMap(() => color.toArray())
				}),
			),
			3,
		),
	)
	rock.computeVertexNormals()

	const wall = OPENING.map(([right, up]) => pointAt(right, up, DARK_WALL))
	const middle = pointAt(0, -0.4, DARK_WALL)
	const darkness = geometryOf([
		...band(opening, wall),
		...band(
			wall,
			wall.map(() => middle),
		),
	])
	return { rock, darkness }
}

// The hole in the flank of the volcano that the waterfall comes out of. All black, whatever the
// light: no lamp reaches into it.
export function Cave() {
	const { rock, darkness } = useMemo(buildCave, [])
	return (
		<>
			<mesh geometry={rock} castShadow receiveShadow>
				<meshLambertMaterial vertexColors flatShading side={DoubleSide} />
			</mesh>
			<mesh geometry={darkness}>
				<meshBasicMaterial color={DARKNESS} side={DoubleSide} />
			</mesh>
		</>
	)
}
