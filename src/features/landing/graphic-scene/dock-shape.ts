import { DOCK, groundHeight, type Place } from "./island-layout"

// The top of the planks, above the sea.
export const DECK_HEIGHT = 0.72

export type DockPost = Place & {
	// Distance from the start of the dock, and the side of the deck it stands on.
	along: number
	side: -1 | 1
	bottom: number
	top: number
}

const PAIRS_OF_POSTS = 5
const FROM_THE_ENDS = 0.3
// Half the thickness of a post, so that it touches the edge of the deck.
const BESIDE_THE_DECK = 0.07
const DEPTH_IN_SAND = 0.4
// No need to reach the bottom of the sea: the water hides anything deeper.
const DEEPEST = -1.2
const ABOVE_THE_DECK = 0.16
// Boats moor at the last pair.
const MOORING_ABOVE_THE_DECK = 0.42

export function dockPosts(): DockPost[] {
	const step = (DOCK.length - 2 * FROM_THE_ENDS) / (PAIRS_OF_POSTS - 1)
	const { sin, cos } = Math
	return Array.from({ length: PAIRS_OF_POSTS }, (_, pair) => pair).flatMap(
		(pair) =>
			([-1, 1] as const).map((side) => {
				const along = FROM_THE_ENDS + pair * step
				const across = side * (DOCK.width / 2 + BESIDE_THE_DECK)
				const place = {
					x: DOCK.x + sin(DOCK.rotation) * along + cos(DOCK.rotation) * across,
					z: DOCK.z + cos(DOCK.rotation) * along - sin(DOCK.rotation) * across,
				}
				const isMooring = pair === PAIRS_OF_POSTS - 1
				return {
					...place,
					along,
					side,
					bottom: Math.max(groundHeight(place) - DEPTH_IN_SAND, DEEPEST),
					top:
						DECK_HEIGHT + (isMooring ? MOORING_ABOVE_THE_DECK : ABOVE_THE_DECK),
				}
			}),
	)
}
