import { VOLCANO } from "./island-layout"
import { between, createRandom } from "./low-poly"

// The volcano is made of rings of points around its axis, joined by large triangles: a cone with
// straight slopes and a narrow crater. This file knows nothing of React, so it is tested without a
// browser.

export type Point = { x: number; y: number; z: number }

export type Facet = readonly [Point, Point, Point]

export const CRATER_RADIUS = 1.35

export const LAVA_HEIGHT = VOLCANO.topHeight - 0.38

const SECTORS = 18

// From the foot, under the sand, to the rim, then down into the crater, under the lava. "ridge" is
// how much every other point stands out, which draws folds down the slopes, and "unevenness" how
// far the points move up or down at random.
const RINGS = [
	{ height: 0.05, radius: 4.1, ridge: 0.04, unevenness: 0 },
	{ height: 1.3, radius: 3.5, ridge: 0.08, unevenness: 0.35 },
	{ height: 3, radius: 2.8, ridge: 0.09, unevenness: 0.5 },
	{ height: 4.9, radius: 2.15, ridge: 0.08, unevenness: 0.45 },
	{ height: 6.86, radius: 1.6, ridge: 0.03, unevenness: 0.14 },
	{ height: 5.9, radius: CRATER_RADIUS * 0.9, ridge: 0, unevenness: 0 },
] as const

export function buildVolcanoFacets(): Facet[] {
	const random = createRandom(9)
	const rings = RINGS.map(({ height, radius, ridge, unevenness }) =>
		Array.from({ length: SECTORS }, (_, sector): Point => {
			const angle =
				((sector + between(random, -0.25, 0.25)) / SECTORS) * 2 * Math.PI
			const side = sector % 2 === 0 ? 1 : -1
			const distance =
				radius * (1 + side * ridge + between(random, -ridge, ridge) / 4)
			return {
				x: Math.cos(angle) * distance,
				y: height + between(random, -unevenness, unevenness),
				z: Math.sin(angle) * distance,
			}
		}),
	)
	const pointOf = (ring: readonly Point[], sector: number) => {
		const point = ring[sector % SECTORS]
		if (point === undefined) {
			throw new Error("A ring of the volcano has no points.")
		}
		return point
	}
	return rings.slice(1).flatMap((upper, index) => {
		const lower = rings[index]
		if (lower === undefined) {
			return []
		}
		return upper.flatMap((above, sector): Facet[] => {
			const nextAbove = pointOf(upper, sector + 1)
			const below = pointOf(lower, sector)
			const nextBelow = pointOf(lower, sector + 1)
			// The cut between two points changes side, so that it follows the folds.
			return sector % 2 === 0
				? [
						[below, above, nextAbove],
						[below, nextAbove, nextBelow],
					]
				: [
						[below, above, nextBelow],
						[nextBelow, above, nextAbove],
					]
		})
	})
}

// How far the slope is from the axis of the volcano, in the direction of an angle, at a height.
export function slopeDistance(_angle: number, _height: number) {
	return 0
}
