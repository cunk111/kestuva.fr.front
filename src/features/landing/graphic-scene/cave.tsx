import { useMemo } from "react"
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	DoubleSide,
	MathUtils,
} from "three"
import { between, createRandom } from "@/features/low-poly/low-poly"
import { cavePoint, DARK_WALL, FRONT, OPENING } from "./cave-shape"
import { VOLCANO } from "./island-layout"
import { ROCK_AT_FOOT, ROCK_AT_TOP } from "./volcano"
import type { Facet, Point } from "./volcano-shape"
import { SPRING_HEIGHT } from "./waterfall-shape"

const DARKNESS = "#080505"

// The rock around the opening, given like OPENING.
const SURROUND = [
	[-0.82, -0.6],
	[-0.78, 0.46],
	[-0.44, 1.02],
	[0.1, 1.24],
	[0.56, 0.94],
	[0.8, 0.36],
	[0.8, -0.6],
] as const

// How far back the rock goes, as a distance from the axis of the volcano.
const BACK = 1.2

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
	const opening = OPENING.map(([right, up]) => cavePoint(right, up, FRONT))
	const surround = SURROUND.map(([right, up]) =>
		cavePoint(right, up, FRONT - between(random, 0.02, 0.2)),
	)
	const buried = SURROUND.map(([right, up]) =>
		cavePoint(right * 1.1, up * 1.1, BACK),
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

	const wall = OPENING.map(([right, up]) => cavePoint(right, up, DARK_WALL))
	const middle = cavePoint(0, -0.4, DARK_WALL)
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
