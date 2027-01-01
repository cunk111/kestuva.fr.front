// The still picture shows this side, and the object starts from it.
export const STARTING_ANGLE = -0.5

const SECONDS_PER_TURN = 12
export const TURN_PER_SECOND = (2 * Math.PI) / SECONDS_PER_TURN

// A picture that comes late, after a pause or a hidden tab, must not make anything jump.
const LONGEST_STEP = 0.1

// The time to add for a picture drawn "elapsed" seconds after the one before.
export function stepOf(elapsed: number) {
	return Math.min(elapsed, LONGEST_STEP)
}

// In radians, "elapsed" seconds later.
export function turnFrom(angle: number, elapsed: number) {
	return angle + stepOf(elapsed) * TURN_PER_SECOND
}
