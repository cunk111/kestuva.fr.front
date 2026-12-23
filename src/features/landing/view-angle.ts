// Where the view stands on its circle around the island. The angle is in radians, from 0 to a full
// turn, and grows as the view goes to the right.
export type View = {
	angle: number
	// What remains to turn after a press on a Rotation control.
	stepLeft: number
	// Whether a picture of this step has already been drawn.
	isGliding: boolean
	// Until the Visitor turns the view themselves, it turns slowly on its own (AC6.7, AC6.11).
	isLeftAlone: boolean
	// How high the view stands, as an angle seen from the centre of the island, in radians (plan 002,
	// D12), and what remains to tilt after a press on a Tilt control.
	height: number
	heightLeft: number
}

const DEGREE = Math.PI / 180

export const LOWEST_HEIGHT = 5 * DEGREE
export const HIGHEST_HEIGHT = 89 * DEGREE
// The height of the view of spec 001 (AC4.7).
export const STARTING_HEIGHT = 19.5 * DEGREE

export const STARTING_VIEW: View = {
	angle: 0,
	stepLeft: 0,
	isGliding: false,
	isLeftAlone: true,
	height: STARTING_HEIGHT,
	heightLeft: 0,
}

// The limit the view stands at, or is gliding to: its Tilt control can go no further (D13).
export type TiltLimit = "lowest" | "highest"

const FULL_TURN = 2 * Math.PI
const STEP = FULL_TURN / 8
// Tom adjusts this step by eye (D12).
const TILT_STEP = 10 * DEGREE
// Close enough to a limit to count as standing on it.
const AT_LIMIT = 1e-9
// Tom adjusts this speed by eye: a full turn in 2 minutes.
const SLOW_TURN_PER_SECOND = FULL_TURN / 120

// A step slows down as it nears its end: this is the time it takes to do about two thirds of it.
const GLIDE_SECONDS = 0.15
const END_OF_STEP = 0.0005
// While paused, no picture is drawn before a step, so the time since the last one means nothing.
const FIRST_GLIDE_SECONDS = 1 / 60

// A picture that comes late, after the tab was hidden for example, must not make the view jump.
const LONGEST_ELAPSED = 0.1

function wrap(angle: number) {
	return ((angle % FULL_TURN) + FULL_TURN) % FULL_TURN
}

function clampHeight(height: number) {
	return Math.min(Math.max(height, LOWEST_HEIGHT), HIGHEST_HEIGHT)
}

// The part of a step done in that time: it slows down as it nears its end.
function glide(left: number, seconds: number) {
	return Math.abs(left) < END_OF_STEP
		? left
		: left * (1 - Math.exp(-seconds / GLIDE_SECONDS))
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
		...view,
		angle: wrap(view.angle - pixels / islandRadiusInPixels),
		stepLeft: 0,
		isGliding: false,
		isLeftAlone: false,
	}
}

export function stepView(view: View, steps: number): View {
	return {
		...view,
		stepLeft: view.stepLeft + steps * STEP,
		isLeftAlone: false,
	}
}

// Steps go on while the scene is paused (AC6.6, AC4.6); the slow turn does not (AC6.12). Tilting
// leaves the slow turn alone (AC4.9).
export function advanceView(
	view: View,
	elapsed: number,
	isPaused: boolean,
): View {
	if (view.stepLeft === 0 && view.heightLeft === 0) {
		if (view.isLeftAlone && !isPaused) {
			const seconds = Math.min(elapsed, LONGEST_ELAPSED)
			return {
				...view,
				angle: wrap(view.angle + SLOW_TURN_PER_SECOND * seconds),
			}
		}
		return view
	}
	// The real time, even on a device that draws few pictures: a step must not drag on there.
	const seconds = view.isGliding
		? elapsed
		: Math.min(elapsed, FIRST_GLIDE_SECONDS)
	const turn = glide(view.stepLeft, seconds)
	const tilt = glide(view.heightLeft, seconds)
	const slowTurn =
		view.isLeftAlone && !isPaused
			? SLOW_TURN_PER_SECOND * Math.min(elapsed, LONGEST_ELAPSED)
			: 0
	const stepLeft = view.stepLeft - turn
	const heightLeft = view.heightLeft - tilt
	return {
		...view,
		angle: wrap(view.angle + turn + slowTurn),
		stepLeft,
		height: view.height + tilt,
		heightLeft,
		isGliding: stepLeft !== 0 || heightLeft !== 0,
	}
}

// Up is a positive step. A step that would go past a limit stops at it (AC4.2).
export function tiltView(view: View, steps: number): View {
	const target = clampHeight(view.height + view.heightLeft + steps * TILT_STEP)
	return { ...view, heightLeft: target - view.height }
}

// The near shore follows the pointer, so dragging down raises the view and shows the island more
// from above (AC4.1).
export function dragTilt(
	view: View,
	pixels: number,
	islandRadiusInPixels: number,
): View {
	if (pixels === 0) {
		return view
	}
	return {
		...view,
		height: clampHeight(view.height + pixels / islandRadiusInPixels),
		heightLeft: 0,
	}
}

export function tiltLimit(view: View): TiltLimit | undefined {
	const target = view.height + view.heightLeft
	if (target >= HIGHEST_HEIGHT - AT_LIMIT) {
		return "highest"
	}
	return target <= LOWEST_HEIGHT + AT_LIMIT ? "lowest" : undefined
}
