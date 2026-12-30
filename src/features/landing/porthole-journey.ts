import type { View } from "./view-angle"

// The trip of the view from the island to the Porthole of the sign-in, and back (plan 007, D6).
export type Journey = {
	isGoing: boolean
	elapsed: number
	seconds: number
	fromAngle: number
	// How far the view turns, in radians, always in the direction of the slow turn.
	turn: number
	fromHeight: number
	toHeight: number
	fromFraming: number
}

// What a moment of the trip looks like. "framing" goes from 0, the island in the middle of the
// screen, to 1, the island in the Porthole. It also fills the ring.
export type JourneyMoment = {
	angle: number
	height: number
	framing: number
	isOver: boolean
}

const FULL_TURN = 2 * Math.PI
// A shorter turn would hardly be seen: the view then makes a full one more.
const SHORTEST_TURN = FULL_TURN / 4
const SHORTEST_SECONDS = 1.9
const MORE_SECONDS_PER_TURN = 1.1
const RETURN_SECONDS = 0.9
const ENTRY_SECONDS = 1.5

// Starts and stops without a jolt.
function ease(share: number) {
	return share ** 3 * (share * (share * 6 - 15) + 10)
}

// The view finishes its turn, faster, and stops where it faces the hut: the angle 0.
export function goToPorthole(
	view: View,
	framing: number,
	toHeight: number,
): Journey {
	const left = (FULL_TURN - view.angle) % FULL_TURN
	const turn = left < SHORTEST_TURN ? left + FULL_TURN : left
	return {
		isGoing: true,
		elapsed: 0,
		seconds: SHORTEST_SECONDS + (MORE_SECONDS_PER_TURN * turn) / FULL_TURN,
		fromAngle: view.angle,
		turn,
		fromHeight: view.height,
		toHeight,
		fromFraming: framing,
	}
}

// The view stays where it is, and the island comes back to the middle of the screen. It takes its time for a
// User who has just signed in, and goes through the Porthole (plan 009, D16).
export function leavePorthole(
	view: View,
	framing: number,
	isEntering: boolean,
): Journey {
	return {
		isGoing: false,
		elapsed: 0,
		seconds: isEntering ? ENTRY_SECONDS : RETURN_SECONDS,
		fromAngle: view.angle,
		turn: 0,
		fromHeight: view.height,
		toHeight: view.height,
		fromFraming: framing,
	}
}

export function momentOf(journey: Journey): JourneyMoment {
	const isOver = journey.elapsed >= journey.seconds
	const done = isOver ? 1 : ease(journey.elapsed / journey.seconds)
	const toFraming = journey.isGoing ? 1 : 0
	return {
		angle: (journey.fromAngle + journey.turn * done) % FULL_TURN,
		height: journey.fromHeight + (journey.toHeight - journey.fromHeight) * done,
		framing: journey.fromFraming + (toFraming - journey.fromFraming) * done,
		isOver,
	}
}
