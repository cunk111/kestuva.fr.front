// How far from an edge a tap still counts, as a share of the screen. The middle does nothing, so a
// tap on the island never moves it.
const EDGE = 0.25
// A finger always moves a little: beyond this many pixels, it is a drag.
export const LONGEST_TAP_MOVE = 8

// The step that a tap or a click asks for: towards the nearest edge, to the right and up. This is
// how to move the view without dragging nor a keyboard (WCAG 2.5.7), and the only way to tilt it on
// a touch screen, where a vertical swipe scrolls the page.
export function stepForTap(
	point: { x: number; y: number },
	screen: { width: number; height: number },
): { turn: number; tilt: number } | undefined {
	const across = point.x / screen.width
	const down = point.y / screen.height
	const edges = [
		{ away: across, turn: -1, tilt: 0 },
		{ away: 1 - across, turn: 1, tilt: 0 },
		{ away: down, turn: 0, tilt: 1 },
		{ away: 1 - down, turn: 0, tilt: -1 },
	]
	const nearest = edges.reduce((best, edge) =>
		edge.away < best.away ? edge : best,
	)
	return nearest.away < EDGE
		? { turn: nearest.turn, tilt: nearest.tilt }
		: undefined
}
