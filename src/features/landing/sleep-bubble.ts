import type { CSSProperties } from "react"

export type SleepBubble = {
	rotationDegrees: number
	directionDegrees: number
	distanceRem: number
	startScale: number
	endScale: number
	lifeSeconds: number
}

export const SLEEP_BUBBLE_ARC_DEGREES = 25

// Screen coordinates (y points down): -68° is up and slightly to the right.
const CENTRE_OF_ARC_DEGREES = -68
const MIN_START_SCALE = 0.55
const START_SCALE_RANGE = 0.5
// Life is proportional to size at birth: a scale of 1 lives 4 s.
const LIFE_SECONDS_PER_SCALE = 4
const MIN_GROWTH_PER_SECOND = 0.08
const GROWTH_PER_SECOND_RANGE = 0.14
// Speed is inversely proportional to size at birth, so bigger letters move more slowly. As life
// is proportional to that size, every letter ends up travelling the same distance.
const DISTANCE_REM = 4
// A letter's up is -90° on screen: turning it by direction + 90° makes it rise upright along its path.
const UPRIGHT_OFFSET_DEGREES = 90

export function rollSleepBubble(random: () => number): SleepBubble {
	const startScale = MIN_START_SCALE + random() * START_SCALE_RANGE
	const growthPerSecond =
		MIN_GROWTH_PER_SECOND + random() * GROWTH_PER_SECOND_RANGE
	const directionDegrees =
		CENTRE_OF_ARC_DEGREES + (random() - 0.5) * SLEEP_BUBBLE_ARC_DEGREES
	const lifeSeconds = LIFE_SECONDS_PER_SCALE * startScale

	return {
		rotationDegrees: directionDegrees + UPRIGHT_OFFSET_DEGREES,
		directionDegrees,
		distanceRem: DISTANCE_REM,
		startScale,
		endScale: startScale + growthPerSecond * lifeSeconds,
		lifeSeconds,
	}
}

export type LivingBubble = {
	id: number
	bubble: SleepBubble
	delaySeconds: number
}

export const BUBBLE_COUNT = 4
const FIRST_BIRTHS_STAGGER_SECONDS = 0.75

export function firstBirths(
	random: () => number,
	firstId: number,
): LivingBubble[] {
	return Array.from({ length: BUBBLE_COUNT }, (_, index) => ({
		id: firstId + index,
		bubble: rollSleepBubble(random),
		delaySeconds: index * FIRST_BIRTHS_STAGGER_SECONDS,
	}))
}

export function rebirth(
	living: readonly LivingBubble[],
	deadId: number,
	newId: number,
	random: () => number,
): LivingBubble[] {
	return living.map((entry) =>
		entry.id === deadId
			? { id: newId, bubble: rollSleepBubble(random), delaySeconds: 0 }
			: entry,
	)
}

export function styleOf({ bubble, delaySeconds }: LivingBubble): CSSProperties {
	const radians = (bubble.directionDegrees * Math.PI) / 180
	return {
		"--sleep-bubble-rotation": `${bubble.rotationDegrees}deg`,
		"--sleep-bubble-dx": `${Math.cos(radians) * bubble.distanceRem}rem`,
		"--sleep-bubble-dy": `${Math.sin(radians) * bubble.distanceRem}rem`,
		"--sleep-bubble-start-scale": bubble.startScale,
		"--sleep-bubble-end-scale": bubble.endScale,
		animationDuration: `${bubble.lifeSeconds}s`,
		animationDelay: `${delaySeconds}s`,
	}
}
