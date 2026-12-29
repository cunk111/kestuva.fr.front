import type { Direction } from "../starting-view"

export function quotePlace(startingAngle: number): {
	position: Direction
	turn: number
} {
	return { position: [0, 0, 0], turn: startingAngle }
}
