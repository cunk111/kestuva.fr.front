const DEGREE = Math.PI / 180

// The view of spec 001: from 19.5° high, the camera looked down 13.8°, above the centre of the
// island, which kept a strip of sky at the top of the screen.
const STARTING_HEIGHT = 19.5 * DEGREE
const ABOVE_CENTRE = (19.5 - 13.8) * DEGREE
// From straight above, the camera looks at the centre of the island.
const CENTRE_HEIGHT = 89 * DEGREE

// How far down the camera looks, in radians, for the height of the view (plan 002, D12). Up to
// the starting height, it aims as far above the centre as in 001; higher up, closer and closer to
// the centre, which it reaches at 89°.
export function cameraAim(height: number): number {
	const share = Math.min(
		Math.max((CENTRE_HEIGHT - height) / (CENTRE_HEIGHT - STARTING_HEIGHT), 0),
		1,
	)
	return height - ABOVE_CENTRE * share
}
