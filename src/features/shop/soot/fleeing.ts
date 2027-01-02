import type { Random } from "@/features/low-poly/low-poly"

export type Place = {
	width: number
	height: number
	// The Porthole they come out of.
	x: number
	y: number
	diameter: number
}

export type SootBall = {
	// Compared with the others.
	size: number
	pace: number
	// When it comes out.
	leavesAt: number
	// The way it flees in the end, the one it wants for now, and the one it has.
	flees: number
	wants: number
	heading: number
	speed: number
	isStopped: boolean
	changesAt: number
	// From the chest.
	x: number
	y: number
	steps: number
	hasLeft: boolean
}

export function countSootBalls(_page: { width: number; height: number }) {
	return 1
}

export function createSootBalls(count: number, _random: Random): SootBall[] {
	return Array.from({ length: count }, () => ({
		size: 1,
		pace: 1,
		leavesAt: 0,
		flees: 0,
		wants: 0,
		heading: 0,
		speed: 0,
		isStopped: false,
		changesAt: 0,
		x: 0,
		y: 0,
		steps: 0,
		hasLeft: false,
	}))
}

export function flee(
	ball: SootBall,
	_time: number,
	_step: number,
	_place: Place,
	_random: Random,
): SootBall {
	return ball
}

export function poseOf(_ball: SootBall, _time: number, _place: Place) {
	return { isVisible: true, x: 0, y: 0 }
}
