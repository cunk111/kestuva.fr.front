import { OPEN } from "./empty-treasure-chest"
import { LOOKS_DOWN } from "./studio"
import { STARTING_ANGLE, TURN_PER_SECOND } from "./turning"

// Where everything is, "time" seconds after the start (plan 011, D7). The unit is the radius of the ball in
// which the Product turns, x goes to the right of the screen and y goes up. The timings are those of the trial that Tom approved.

export type Pose = {
	isVisible: boolean
	x: number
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
		x: 0,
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
		x: 0,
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

const LEAF_RISES = 4.6
const LEAF_FALLS = 5.6
const LEAF_LANDS = 11.6
const LEAF_TOP = 0.95
const ON_THE_WATER = -0.93

// Up out of the chest, then down from side to side, less and less, until it lies on the water.
function leafAt(time: number): Pose {
	const rising = share(LEAF_RISES, LEAF_FALLS, time)
	const falling = share(LEAF_FALLS, LEAF_LANDS, time)
	const swing = Math.sin(falling * Math.PI * 3.5) * (1 - falling * 0.55)
	const landing = smooth(share(0.86, 1, falling))
	const fallen = falling * 0.85 + falling ** 2 * 0.15
	return {
		isVisible: time > LEAF_RISES,
		x: 0.12 * rising + 0.55 * smooth(falling) + swing * 0.34,
		y:
			falling === 0
				? 0.1 + (LEAF_TOP - 0.1) * (1 - (1 - rising) ** 2)
				: LEAF_TOP + (ON_THE_WATER - LEAF_TOP) * fallen + Math.abs(swing) * 0.1,
		scale: 0.24 * (0.4 + 0.6 * rising),
		rotation: [
			-0.3 - 0.55 * landing,
			swing * 0.5,
			0.9 * rising + swing * 1.05 * (1 - landing) + 0.7 * landing,
		],
	}
}

// The empty treasure chest opens and stays there. Much later, one dead leaf comes out (AC2.1, AC2.3).
export function emptyChestStoryAt(time: number) {
	const shake = shakeAt(time)
	const hop = 0.07 * Math.sin(share(0.95, 1.25, time) * Math.PI)
	const chest: Pose = {
		isVisible: true,
		x: 0,
		y: hop - 0.12,
		scale: 0.92,
		rotation: [LOOKS_DOWN, STARTING_ANGLE + shake, shake * 0.8],
	}
	return { chest, lidAngle: lidAngleAt(time), leaf: leafAt(time) }
}
