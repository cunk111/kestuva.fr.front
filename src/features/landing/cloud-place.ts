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

// Tom adjusts these by eye (plan 004, D8). A wider swing would keep the cloud farther from the moon,
// and so out of the opening view of a phone at Night.
const SWING = 5
const SECONDS_PER_SWING = 100

// The least distance from the edge of the cloud to the centre of the sun or the moon, in degrees.
// The sun, the wider of the two, is 2.5° from its centre to its edge.
const CLEARANCE = 4

const DEGREE = Math.PI / 180

function degreesBetween(a: Direction, b: Direction) {
	const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
	return Math.acos(Math.min(1, Math.max(-1, dot))) / DEGREE
}

// The same direction, turned to the right around the island.
function turned([x, y, z]: Direction, degrees: number): Direction {
	const cos = Math.cos(degrees * DEGREE)
	const sin = Math.sin(degrees * DEGREE)
	return [x * cos - z * sin, y, z * cos + x * sin]
}

// Where the middle of the cloud is at a scene time, in seconds. It starts in the middle of its swing,
// to the right, and slows down before it turns back.
export function cloudAt({ direction, swing }: Cloud, time: number): Direction {
	const share = Math.sin((time / SECONDS_PER_SWING) * 2 * Math.PI)
	return turned(direction, swing * share)
}

// How close the middle of the cloud ever comes to a direction: where its swing passes it, or at the
// nearer end of its swing.
function closestDistance({ direction, swing }: Cloud, body: Direction) {
	const [x, , z] = direction
	const across = x * body[2] - z * body[0]
	const along = x * body[0] + z * body[2]
	const toTheRight = Math.atan2(across, along) / DEGREE
	const nearest = Math.min(Math.max(toTheRight, -swing), swing)
	return degreesBetween(turned(direction, nearest), body)
}

function drawCloud(random: () => number): Cloud {
	const width = SMALLEST_WIDTH + random() * (LARGEST_WIDTH - SMALLEST_WIDTH)
	const angle = random() * 360
	const height = LOWEST_HEIGHT + random() * (HIGHEST_HEIGHT - LOWEST_HEIGHT)
	return { direction: directionAt(angle, height), width, swing: SWING }
}

// A cloud of a random size at a random place, low over the sea, which never drifts in front of the
// directions to avoid (AC4.2, AC4.3; spec 004, AC4.2). Each of them rules out about a tenth of the
// horizon, so the first or the second try is nearly always the good one.
export function placeCloud(
	random: () => number,
	avoid: readonly Direction[],
): Cloud {
	let cloud = drawCloud(random)
	while (
		avoid.some(
			(direction) =>
				closestDistance(cloud, direction) < cloud.width / 2 + CLEARANCE,
		)
	) {
		cloud = drawCloud(random)
	}
	return cloud
}
