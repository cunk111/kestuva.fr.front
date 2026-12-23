import type { HERMIT_CRABS } from "./island-layout"

// Where things are at a given time, in seconds since the scene started. These functions know
// nothing of React or three.js, so they are tested without a browser or a real clock.

const TURN = 2 * Math.PI

// A picture that comes late, after the tab was hidden for example, must not make things jump.
const LONGEST_STEP = 0.1

export function advanceTime(time: number, elapsed: number) {
	return time + Math.min(elapsed, LONGEST_STEP)
}

export type HermitCrabPlace = (typeof HERMIT_CRABS)[number]

// Each crab walks along a figure of eight that starts and crosses itself at its place.
const WALK_LENGTH = 0.37
const WALK_WIDTH = 0.26
const STOPS_PER_WALK = 5

export function hermitCrabAt(crab: HermitCrabPlace, time: number) {
	const secondsPerWalk = 26 + (crab.seed % 5) * 3
	const steady = (time / secondsPerWalk) * TURN
	// Never quite stops: it slows down to a tenth of its pace, then hurries on.
	const step =
		steady - (0.9 / STOPS_PER_WALK) * Math.sin(STOPS_PER_WALK * steady)

	const forwards = WALK_LENGTH * Math.sin(step)
	const sideways = (WALK_WIDTH / 2) * Math.sin(2 * step)
	const heading = Math.atan2(
		WALK_WIDTH * Math.cos(2 * step),
		WALK_LENGTH * Math.cos(step),
	)

	const { sin, cos } = Math
	return {
		x: crab.x + sin(crab.rotation) * forwards + cos(crab.rotation) * sideways,
		z: crab.z + cos(crab.rotation) * forwards - sin(crab.rotation) * sideways,
		rotation: crab.rotation + heading,
	}
}

// Strength of the campfire around 1. Three slow waves that never line up look random. The change
// stays under 10%, below what WCAG 2.3.1 counts as a flash.
export function flickerAt(time: number) {
	return (
		1 +
		0.02 * Math.sin(time * 5.3) +
		0.015 * Math.sin(time * 8.1 + 1.3) +
		0.012 * Math.sin(time * 2.2 + 4)
	)
}

// One "z", from the window (life = 0) to where it vanishes (life = 1): out from under the roof,
// then up. Distances are from the middle of the window.
export function sleepBubbleAt(life: number) {
	return {
		right: 0.15 + 1.2 * life,
		up: 0.08 + 2 * life ** 1.25,
		out: 0.25 + 0.8 * Math.min(1, life * 2.4),
		size: 0.17 + 0.37 * life,
		opacity: Math.max(0, Math.min(1, life * 8, (1 - life) * 4)),
	}
}

export const LAVA_BUBBLES = 7

// A bubble of the lava. Distances are shares of the radius of the crater, from its middle.
export type LavaBubble = {
	x: number
	z: number
	size: number
	// How far it stands out of the lava, from 0 (flat) to 1.
	swell: number
	// How far its last ring has spread since it burst, from 0 to 1.
	burst: number
}

export function lavaBubbleAt(_index: number, _time: number): LavaBubble {
	return { x: 0, z: 0, size: 0, swell: 0, burst: 0 }
}
