import {
	between,
	createRandom,
	type Random,
} from "@/features/low-poly/low-poly"
import { ISLAND_RADIUS, outlineRadius } from "./island-layout"

// The sea is made of rings of triangles around the island (D16). Each ring is wider than the one
// inside it, so the triangles look about the same size on screen from the shore to the horizon.

export type Point = { x: number; y: number; z: number }

export type Facet = readonly [Point, Point, Point]

export const SEA_RADIUS = 420

const POINTS_PER_RING = 72
const RING_GROWTH = 1 + (2 * Math.PI * 0.9) / POINTS_PER_RING
// The first ring is hidden under the sand.
const FIRST_RING_RADIUS = ISLAND_RADIUS * 0.6

// How far a point may move from its regular place, as a share of the distance to its neighbour.
// Above a third or so, triangles start to fold over one another.
const JITTER = 0.3

// The water is flat up to this distance from the shore, then the waves rise little by little.
const CALM_WIDTH = 0.4
const RISING_WIDTH = 3

function waveHeight(random: Random, x: number, z: number, spacing: number) {
	const fromShore = Math.hypot(x, z) - outlineRadius(Math.atan2(z, x))
	if (fromShore <= CALM_WIDTH) {
		return 0
	}
	const rise = Math.min(1, (fromShore - CALM_WIDTH) / RISING_WIDTH)
	// Larger triangles need higher waves to catch the light as much. Far away, waves are lower: seen
	// from the side, they would look like rocks.
	const reach = (Math.min(spacing, 6) * 0.15) / (1 + fromShore * 0.012)
	return rise * between(random, -reach, reach)
}

function buildRing(random: Random, index: number): Point[] {
	const radius = FIRST_RING_RADIUS * RING_GROWTH ** index
	const spacing = (2 * Math.PI * radius) / POINTS_PER_RING
	const isBorder = index === 0 || radius >= SEA_RADIUS
	const jitter = isBorder ? 0 : JITTER
	// Every other ring is turned by half a step, which makes the triangles close to equilateral.
	const shift = (index % 2) / 2
	return Array.from({ length: POINTS_PER_RING }, (_, place) => {
		const step = place + shift + between(random, -jitter, jitter)
		const angle = (step / POINTS_PER_RING) * 2 * Math.PI
		const distance = radius + between(random, -jitter, jitter) * spacing
		const x = Math.cos(angle) * distance
		const z = Math.sin(angle) * distance
		return { x, y: waveHeight(random, x, z, spacing), z }
	})
}

function pointOf(ring: readonly Point[], place: number) {
	const point = ring[place % ring.length]
	if (point === undefined) {
		throw new Error("A ring of the sea has no points.")
	}
	return point
}

function joinRings(
	inner: readonly Point[],
	outer: readonly Point[],
	isInnerShifted: boolean,
): Facet[] {
	return inner.flatMap((_, place): Facet[] => {
		const near = pointOf(inner, place)
		const nextNear = pointOf(inner, place + 1)
		const far = pointOf(outer, place)
		const nextFar = pointOf(outer, place + 1)
		return isInnerShifted
			? [
					[near, nextFar, far],
					[near, nextNear, nextFar],
				]
			: [
					[near, nextNear, far],
					[nextNear, nextFar, far],
				]
	})
}

export function buildSeaFacets(): Facet[] {
	const random = createRandom(7)
	const ringCount =
		Math.ceil(
			Math.log(SEA_RADIUS / FIRST_RING_RADIUS) / Math.log(RING_GROWTH),
		) + 1
	const rings = Array.from({ length: ringCount }, (_, index) =>
		buildRing(random, index),
	)
	return rings.slice(1).flatMap((outer, index) => {
		const inner = rings[index]
		return inner === undefined ? [] : joinRings(inner, outer, index % 2 === 1)
	})
}
