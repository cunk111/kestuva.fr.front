import { OPEN } from "./empty-treasure-chest"
import { LOOKS_DOWN } from "./studio"
import { STARTING_ANGLE, TURN_PER_SECOND } from "./turning"

// Where everything is, "time" seconds after the start (plan 011, D7). The unit is the radius of the ball in
// which the Product turns, and y goes up the screen. The timings are those of the trial that Tom approved.

export type Pose = {
	isVisible: boolean
	y: number
	scale: number
	rotation: [x: number, y: number, z: number]
}

// How far between two moments: 0 before, 1 after.
function share(from: number, to: number, time: number) {
	return Math.min(Math.max((time - from) / (to - from), 0), 1)
}

const smooth = (x: number) => x * x * (3 - 2 * x)

// Goes a little too far, then comes back.
const spring = (x: number) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2

// To and fro, in radians, until the lid opens.
function shakeAt(time: number) {
	const strength = share(0.35, 0.55, time) * (1 - share(0.95, 1.05, time))
	return strength * Math.sin(time * 46) * 0.055
}

function lidAngleAt(time: number) {
	// The lid also rattles while the chest shakes, but never into the box.
	const rattle = Math.min(shakeAt(time), 0) * 1.6
	return OPEN * spring(share(0.95, 1.4, time)) + rattle
}

const COMES_OUT = 1.12
const LANDS = 2.15
// Near the top of its jump, when it leaves the sea behind.
const IN_FRONT = 1.84
// How much further than its slow turn the Product goes while it jumps out.
const JUMP_TURN = 5.4

function productAt(time: number): Pose {
	const jump = share(COMES_OUT, LANDS, time)
	const settling = share(COMES_OUT, 2.6, time)
	return {
		isVisible: time > COMES_OUT,
		y: 0.38 * Math.sin(jump * Math.PI) - 0.58 * (1 - smooth(jump)),
		scale: 0.12 + 0.88 * spring(jump),
		rotation: [
			LOOKS_DOWN,
			STARTING_ANGLE +
				time * TURN_PER_SECOND +
				JUMP_TURN * (1 - (1 - settling) ** 3),
			0,
		],
	}
}

// The Sea chest floats, opens, lets the Product out, then sinks.
export function seaChestStoryAt(time: number) {
	const shake = shakeAt(time)
	const sinking = smooth(share(1.75, 2.7, time))
	const bob = Math.sin(time * 2.4) * 0.025
	const chest: Pose = {
		isVisible: sinking < 1,
		y: -0.69 + 1.2 * bob - 0.88 * sinking,
		scale: 0.72 * (1 - 0.25 * sinking),
		rotation: [
			LOOKS_DOWN + 0.5 * sinking,
			-0.4 + shake,
			bob + shake + 0.35 * sinking,
		],
	}
	return {
		chest,
		lidAngle: lidAngleAt(time),
		product: productAt(time),
		isProductBehindSea: time < IN_FRONT,
	}
}

const NOWHERE = {
	isVisible: false,
	x: 0,
	y: 0,
	scale: 0,
	rotation: [0, 0, 0] as const,
}

export function emptyChestStoryAt(_time: number) {
	return { chest: NOWHERE, lidAngle: 0, leaf: NOWHERE }
}
