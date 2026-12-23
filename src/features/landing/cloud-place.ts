import type { Direction } from "./starting-view"

// The one cloud of the sky: where its middle is seen from the camera, and how wide it looks, in
// degrees.
export type Cloud = { direction: Direction; width: number }

export function placeCloud(
	_random: () => number,
	_avoid: readonly Direction[],
): Cloud {
	return { direction: [0, 0, -1], width: 0 }
}
