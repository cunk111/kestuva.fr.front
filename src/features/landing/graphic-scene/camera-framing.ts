import { STARTING_VIEW } from "../view-angle"
import { cameraAim } from "./camera-aim"

export const VERTICAL_FIELD_OF_VIEW_DEGREES = 35

// How much of the screen the island covers, at most: nearly the whole width of a phone (AC4.7),
// and less than the height of a wide screen, which leaves room for the sea and the sky.
const MAX_SHARE_OF_WIDTH = 0.92
const MAX_SHARE_OF_HEIGHT = 0.8

const HALF_HEIGHT_AT_DISTANCE_1 = Math.tan(
	(VERTICAL_FIELD_OF_VIEW_DEGREES * Math.PI) / 360,
)

// The highest thing of the island stays below this share of the way from the middle of the screen
// to its top edge.
const MAX_SHARE_ABOVE_MIDDLE = 0.95

// The distance from which the highest point of the island is on screen in the starting view,
// wherever on the island it stands: the nearer to the viewer, the higher it looks.
function distanceForTop(topHeight: number, islandRadius: number) {
	const elevation = STARTING_VIEW.height
	const highest =
		Math.atan(MAX_SHARE_ABOVE_MIDDLE * HALF_HEIGHT_AT_DISTANCE_1) -
		cameraAim(elevation)
	const slope = Math.tan(highest)
	return (
		(topHeight + islandRadius * slope) /
		(Math.sin(elevation) + Math.cos(elevation) * slope)
	)
}

export function frameIsland({
	islandRadius,
	topHeight,
	aspect,
}: {
	islandRadius: number
	// How high the island rises above the sea: the top of the volcano.
	topHeight: number
	aspect: number
}) {
	const halfWidthAtDistance1 = HALF_HEIGHT_AT_DISTANCE_1 * aspect
	const distance = Math.max(
		islandRadius / (MAX_SHARE_OF_WIDTH * halfWidthAtDistance1),
		islandRadius / (MAX_SHARE_OF_HEIGHT * HALF_HEIGHT_AT_DISTANCE_1),
		distanceForTop(topHeight, islandRadius),
	)
	return {
		distance,
		shareOfHeight: islandRadius / (distance * HALF_HEIGHT_AT_DISTANCE_1),
	}
}
