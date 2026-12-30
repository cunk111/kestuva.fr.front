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

const NO_TRIP: Journey = {
	isGoing: false,
	elapsed: 0,
	seconds: 0,
	fromAngle: 0,
	turn: 0,
	fromHeight: 0,
	toHeight: 0,
	fromFraming: 0,
}

export function goToPorthole(
	_view: View,
	_framing: number,
	_toHeight: number,
): Journey {
	return NO_TRIP
}

export function leavePorthole(_view: View, _framing: number): Journey {
	return NO_TRIP
}

export function momentOf(_journey: Journey): JourneyMoment {
	return { angle: 0, height: 0, framing: 0, isOver: true }
}
