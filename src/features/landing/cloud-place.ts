import { type Direction, directionAt } from "./starting-view"

// The one cloud of the sky: where its middle is seen from the camera, how wide it looks, and how far
// it drifts along the horizon on each side of that direction (plan 004, D8). In degrees.
export type Cloud = { direction: Direction; width: number; swing: number }

const SMALLEST_WIDTH = 6
const LARGEST_WIDTH = 14
// How high the middle of the cloud stands, in degrees. The starting view shows only the lowest 4° or
// so of the sky: any higher, most clouds would be cut or out of the picture. The widest cloud
// reaches less than 2° below its middle, so it never touches the sea.
const LOWEST_HEIGHT = 2.5
const HIGHEST_HEIGHT = 3.5

// The least distance from the edge of the cloud to the centre of the sun or the moon, in degrees.
// The sun, the wider of the two, is 2.5° from its centre to its edge.
const CLEARANCE = 4

const DEGREE = Math.PI / 180

function degreesBetween(a: Direction, b: Direction) {
	const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
	return Math.acos(Math.min(1, Math.max(-1, dot))) / DEGREE
}

function drawCloud(random: () => number): Cloud {
	const width = SMALLEST_WIDTH + random() * (LARGEST_WIDTH - SMALLEST_WIDTH)
	const angle = random() * 360
	const height = LOWEST_HEIGHT + random() * (HIGHEST_HEIGHT - LOWEST_HEIGHT)
	return { direction: directionAt(angle, height), width, swing: 0 }
}

// A cloud of a random size at a random place, low over the sea and never in front of the
// directions to avoid (AC4.2, AC4.3). Each of them rules out less than a tenth of the horizon, so
// the first or the second try is nearly always the good one.
export function placeCloud(
	random: () => number,
	avoid: readonly Direction[],
): Cloud {
	let cloud = drawCloud(random)
	while (
		avoid.some(
			(direction) =>
				degreesBetween(cloud.direction, direction) <
				cloud.width / 2 + CLEARANCE,
		)
	) {
		cloud = drawCloud(random)
	}
	return cloud
}

// Not written yet.
export function cloudAt({ direction }: Cloud, _time: number): Direction {
	return direction
}
