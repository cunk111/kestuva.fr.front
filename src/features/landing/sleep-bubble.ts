export type SleepBubble = {
	rotationDegrees: number
	directionDegrees: number
	distanceRem: number
	startScale: number
	endScale: number
	lifeSeconds: number
}

export const SLEEP_BUBBLE_ARC_DEGREES = 25

export function rollSleepBubble(_random: () => number): SleepBubble {
	return {
		rotationDegrees: 0,
		directionDegrees: 0,
		distanceRem: 0,
		startScale: 0,
		endScale: 0,
		lifeSeconds: 0,
	}
}
