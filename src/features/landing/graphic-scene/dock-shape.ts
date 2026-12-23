import type { Place } from "./island-layout"

export const DECK_HEIGHT = 0

export type DockPost = Place & {
	// Distance from the start of the dock, and the side of the deck it stands on.
	along: number
	side: -1 | 1
	bottom: number
	top: number
}

export function dockPosts(): DockPost[] {
	return []
}
