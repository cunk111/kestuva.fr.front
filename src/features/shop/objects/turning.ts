const SECONDS_PER_TURN = 12

// A picture that comes late, after a pause or a hidden tab, must not make the object jump.
const LONGEST_STEP = 0.1

// In radians, "elapsed" seconds later.
export function turnFrom(angle: number, elapsed: number) {
	return (
		angle + (Math.min(elapsed, LONGEST_STEP) / SECONDS_PER_TURN) * 2 * Math.PI
	)
}
