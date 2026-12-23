// Where the view stands on its circle around the island. The angle is in radians, from 0 to a full
// turn, and grows as the view goes to the right.
export type View = {
	angle: number
	// What remains to turn after a press on a Rotation control.
	stepLeft: number
	// Until the Visitor turns the view themselves, it turns slowly on its own (AC6.7, AC6.11).
	isLeftAlone: boolean
}

export const STARTING_VIEW: View = { angle: 0, stepLeft: 0, isLeftAlone: true }

const FULL_TURN = 2 * Math.PI
const STEP = FULL_TURN / 8
// Tom adjusts this speed by eye: a full turn in 2 minutes.
const SLOW_TURN_PER_SECOND = FULL_TURN / 120

// A step slows down as it nears its end: this is the time it takes to do about two thirds of it.
const GLIDE_SECONDS = 0.15
const END_OF_STEP = 0.0005

// A picture that comes late, after the tab was hidden for example, must not make the view jump.
const LONGEST_ELAPSED = 0.1

function wrap(angle: number) {
	return ((angle % FULL_TURN) + FULL_TURN) % FULL_TURN
}

// The near shore follows the pointer, so dragging to the right shows more of the left side.
export function dragView(
	view: View,
	pixels: number,
	islandRadiusInPixels: number,
): View {
	if (pixels === 0) {
		return view
	}
	return {
		angle: wrap(view.angle - pixels / islandRadiusInPixels),
		stepLeft: 0,
		isLeftAlone: false,
	}
}

export function stepView(view: View, steps: number): View {
	return {
		angle: view.angle,
		stepLeft: view.stepLeft + steps * STEP,
		isLeftAlone: false,
	}
}

// Steps go on while the scene is paused (AC6.6); the slow turn does not (AC6.12).
export function advanceView(
	view: View,
	elapsed: number,
	isPaused: boolean,
): View {
	const seconds = Math.min(elapsed, LONGEST_ELAPSED)
	if (view.stepLeft !== 0) {
		const isEnding = Math.abs(view.stepLeft) < END_OF_STEP
		const turn = isEnding
			? view.stepLeft
			: view.stepLeft * (1 - Math.exp(-seconds / GLIDE_SECONDS))
		return {
			...view,
			angle: wrap(view.angle + turn),
			stepLeft: view.stepLeft - turn,
		}
	}
	if (view.isLeftAlone && !isPaused) {
		return { ...view, angle: wrap(view.angle + SLOW_TURN_PER_SECOND * seconds) }
	}
	return view
}
