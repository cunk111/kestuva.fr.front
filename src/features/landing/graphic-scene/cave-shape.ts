import { VOLCANO } from "./island-layout"
import { GROOVE_ANGLE, type Point } from "./volcano-shape"
import { SPRING_HEIGHT } from "./waterfall-shape"

// The arch of the opening, from one foot to the other, seen from outside: distances to the right of
// the waterfall and above its spring. Uneven, like broken rock.
export const OPENING = [
	[-0.42, -0.4],
	[-0.44, 0.3],
	[-0.24, 0.68],
	[0.08, 0.8],
	[0.32, 0.6],
	[0.44, 0.24],
	[0.42, -0.4],
] as const

// Distances from the axis of the volcano, at the height of the spring.
export const FRONT = 2.32
// In front of where the water starts, so that it appears at the lip of the cave.
export const DARK_WALL = 2.06
// The front leans back as it rises, like the slope.
const LEAN = 0.2

export function cavePoint(right: number, up: number, away: number): Point {
	const distance = away - up * LEAN
	const { sin, cos } = Math
	return {
		x: VOLCANO.x + cos(GROOVE_ANGLE) * distance + sin(GROOVE_ANGLE) * right,
		y: SPRING_HEIGHT + up,
		z: VOLCANO.z + sin(GROOVE_ANGLE) * distance - cos(GROOVE_ANGLE) * right,
	}
}
