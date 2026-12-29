import type { QuoteSettings } from "../quote/quote-settings"
import { type Direction, turnToStartingView } from "../starting-view"
import { STARTING_HEIGHT } from "../view-angle"
import { frameIsland } from "./camera-framing"
import { ISLAND_RADIUS, VOLCANO } from "./island-layout"

// The settings say how far the words are moved from here: far out at sea, a little to the right, and
// near the horizon. These are the values that the trial of PR 46 started with, so that those of its
// panel still mean the same. The camera of a tall screen is farther and higher.
const FARTHEST = 170
const WIDE_START = { width: 28, side: 17.87, height: 15.6 }
const TALL_START = { width: 27, side: 8.02, height: 20.3 }

// Where the middle of the words is, how wide they are, and how far they are turned around the
// vertical, in radians. They face the starting view, wherever it is around the island, and never move
// afterwards (plan 005, D2).
export function quotePlace(
	startingAngle: number,
	{
		size,
		distance,
		moveX,
		moveY,
	}: Pick<QuoteSettings, "size" | "distance" | "moveX" | "moveY">,
	aspect: number,
): { position: Direction; width: number; turn: number } {
	const start = aspect > 1 ? WIDE_START : TALL_START
	const camera = frameIsland({
		islandRadius: ISLAND_RADIUS,
		topHeight: VOLCANO.topHeight,
		aspect,
	})
	const away = Math.cos(STARTING_HEIGHT) * camera.distance
	const up = Math.sin(STARTING_HEIGHT) * camera.distance
	// Closer to the camera along its line of sight, the words shrink as much as they come closer.
	const share = (away + distance) / (away + FARTHEST)
	return {
		position: turnToStartingView(
			[
				start.side * share + moveX,
				up + (start.height - up) * share + moveY,
				-distance,
			],
			startingAngle,
		),
		width: ((start.width * size) / 100) * share,
		turn: startingAngle,
	}
}
