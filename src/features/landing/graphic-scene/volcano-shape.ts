import { between, createRandom } from "@/features/low-poly/low-poly"
import { VOLCANO, WATERFALL } from "./island-layout"

// The volcano is made of rings of points around its axis, joined by large triangles: a cone with
// straight slopes and a narrow crater. This file knows nothing of React, so it is tested without a
// browser.

export type Point = { x: number; y: number; z: number }

export type Facet = readonly [Point, Point, Point]

export const CRATER_RADIUS = 1.35

export const LAVA_HEIGHT = VOLCANO.topHeight - 0.38

const SECTORS = 18

// From the foot, under the sand, to the rim, then down into the crater, under the lava. "ridge" is
// how much every other point stands out, which draws folds down the slopes, "unevenness" how far
// the points move up or down at random, and "groove" how deep the waterfall has dug.
const RINGS = [
	{ height: 0.05, radius: 4.1, ridge: 0.04, unevenness: 0, groove: 0.55 },
	{ height: 1.3, radius: 3.5, ridge: 0.08, unevenness: 0.35, groove: 0.6 },
	{ height: 3, radius: 2.8, ridge: 0.09, unevenness: 0.5, groove: 0.55 },
	{ height: 4.9, radius: 2.15, ridge: 0.08, unevenness: 0.45, groove: 0.4 },
	{ height: 6.86, radius: 1.6, ridge: 0.03, unevenness: 0.14, groove: 0 },
	{
		height: 5.9,
		radius: CRATER_RADIUS * 0.9,
		ridge: 0,
		unevenness: 0,
		groove: 0,
	},
] as const

export const GROOVE_ANGLE = Math.atan2(
	WATERFALL.to.z - VOLCANO.z,
	WATERFALL.to.x - VOLCANO.x,
)
// Half the width of the bottom of the groove and of its top, as angles around the axis.
export const GROOVE_BOTTOM = 0.15
const GROOVE_TOP = 0.27

type Spoke = { angle: number; side: number; isInGroove: boolean }

// The directions of the points around the axis. The regular ones that fall in the groove make way
// for its four edges.
function spokes(): Spoke[] {
	const regular = Array.from({ length: SECTORS }, (_, sector) => ({
		angle: (sector / SECTORS) * 2 * Math.PI,
		side: sector % 2 === 0 ? 1 : -1,
		isInGroove: false,
	})).filter(({ angle }) => Math.abs(angle - GROOVE_ANGLE) > GROOVE_TOP + 0.1)
	const edges = [-GROOVE_TOP, -GROOVE_BOTTOM, GROOVE_BOTTOM, GROOVE_TOP].map(
		(shift) => ({
			angle: GROOVE_ANGLE + shift,
			side: 0,
			isInGroove: Math.abs(shift) === GROOVE_BOTTOM,
		}),
	)
	return [...regular, ...edges].sort((one, other) => one.angle - other.angle)
}

export function buildVolcanoFacets(): Facet[] {
	const random = createRandom(9)
	const directions = spokes()
	const rings = RINGS.map(({ height, radius, ridge, unevenness, groove }) =>
		directions.map(({ angle, side, isInGroove }): Point => {
			// Around the groove, points keep their direction and their height, so that it runs straight.
			const isLoose = side !== 0
			const shift = between(random, -0.08, 0.08)
			const rise = between(random, -unevenness, unevenness)
			const direction = angle + (isLoose ? shift : 0)
			const distance =
				radius * (1 + side * ridge + between(random, -ridge, ridge) / 4) -
				(isInGroove ? groove : 0)
			return {
				x: Math.cos(direction) * distance,
				y: height + (isLoose ? rise : 0),
				z: Math.sin(direction) * distance,
			}
		}),
	)
	const pointOf = (ring: readonly Point[], spoke: number) => {
		const point = ring[spoke % directions.length]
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
		return upper.flatMap((above, spoke): Facet[] => {
			const nextAbove = pointOf(upper, spoke + 1)
			const below = pointOf(lower, spoke)
			const nextBelow = pointOf(lower, spoke + 1)
			// The cut between two points changes side, so that it follows the folds.
			return spoke % 2 === 0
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

// How far the slope is from the axis of the volcano, in the direction of an angle, at a height:
// where a level line that leaves the axis goes through the farthest facet.
export function slopeDistance(angle: number, height: number) {
	const direction = { x: Math.cos(angle), z: Math.sin(angle) }
	const distances = buildVolcanoFacets().flatMap(([a, b, c]) => {
		const ab = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }
		const ac = { x: c.x - a.x, y: c.y - a.y, z: c.z - a.z }
		const normal = {
			x: ab.y * ac.z - ab.z * ac.y,
			y: ab.z * ac.x - ab.x * ac.z,
			z: ab.x * ac.y - ab.y * ac.x,
		}
		const facing = normal.x * direction.x + normal.z * direction.z
		if (Math.abs(facing) < 1e-9) {
			return []
		}
		const distance =
			(normal.x * a.x + normal.y * (a.y - height) + normal.z * a.z) / facing
		const point = {
			x: direction.x * distance,
			y: height,
			z: direction.z * distance,
		}
		// Inside the facet when it is on the same side of its three edges.
		const sides = [
			[a, b],
			[b, c],
			[c, a],
		].map(([from = a, to = a]) => {
			const edge = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z }
			const away = {
				x: point.x - from.x,
				y: point.y - from.y,
				z: point.z - from.z,
			}
			return (
				(edge.y * away.z - edge.z * away.y) * normal.x +
				(edge.z * away.x - edge.x * away.z) * normal.y +
				(edge.x * away.y - edge.y * away.x) * normal.z
			)
		})
		return distance > 0 && Math.min(...sides) >= -1e-6 ? [distance] : []
	})
	return Math.max(0, ...distances)
}
