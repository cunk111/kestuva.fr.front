import type { Place } from "./island-layout"
import { buildSeaFacets, type Point } from "./sea-facets"

// How the points of the sea go up and down. The shader of sea.tsx moves them on screen, and what
// floats follows the same waves here.

// Waves cross the sea, and each point is a little ahead of them or behind, or they would look like a
// sheet of metal. It is worked out here rather than in the shader, whose rounding differs from one
// graphics card to the next.
const MOST_AHEAD = 2.5

export function aheadOfWaves({ x, z }: Place) {
	const scattered = Math.sin(x * 12.99 + z * 78.23) * 43_758.55
	return (scattered - Math.floor(scattered)) * MOST_AHEAD
}

// The same line as in the shader of sea.tsx: a change there needs one here.
function swellAt({ x, z }: Place, ahead: number, time: number) {
	return Math.cos(time * 0.8 + x * 0.35 + z * 0.55 + ahead)
}

// Nothing floats farther from the island than this.
const FARTHEST = 24

type FloatingPoint = Point & { ahead: number }
let pointsNearTheIsland: readonly FloatingPoint[] | undefined

function nearTheIsland() {
	pointsNearTheIsland ??= [...new Set(buildSeaFacets().flat())]
		.filter(({ x, z }) => Math.hypot(x, z) < FARTHEST)
		.map((point) => ({ ...point, ahead: aheadOfWaves(point) }))
	return pointsNearTheIsland
}

// The size of the patch of water that carries a hull.
const PATCH = 0.7

// How high the water stands around a place, in scene units: the points near it count the most, so
// that nothing jolts when it goes from one facet to the next.
export function waterHeightAt(place: Place, time: number, waveHeight: number) {
	let sum = 0
	let total = 0
	for (const point of nearTheIsland()) {
		const away = (point.x - place.x) ** 2 + (point.z - place.z) ** 2
		if (away < (3 * PATCH) ** 2) {
			const weight = Math.exp(-away / PATCH ** 2)
			sum += weight * point.y * swellAt(point, point.ahead, time)
			total += weight
		}
	}
	return total === 0 ? 0 : (sum / total) * waveHeight
}

// Half the length and half the width that the water carries.
const HALF_LENGTH = 1.2
const HALF_WIDTH = 1.5

// How a boat or a seaplane lies on the water: how high, and how much the water lifts its nose
// (pitch) and leans it to its left (bank), in radians.
export function floatAt(
	{ x, z, heading }: Place & { heading: number },
	time: number,
	waveHeight: number,
) {
	const height = (ahead: number, left: number) =>
		waterHeightAt(
			{
				x: x + Math.sin(heading) * ahead + Math.cos(heading) * left,
				z: z + Math.cos(heading) * ahead - Math.sin(heading) * left,
			},
			time,
			waveHeight,
		)
	const [nose, tail] = [height(HALF_LENGTH, 0), height(-HALF_LENGTH, 0)]
	const [left, right] = [height(0, HALF_WIDTH), height(0, -HALF_WIDTH)]
	return {
		y: (nose + tail + left + right) / 4,
		pitch: Math.atan2(nose - tail, 2 * HALF_LENGTH),
		bank: Math.atan2(right - left, 2 * HALF_WIDTH),
	}
}
