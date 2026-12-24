import type { Theme } from "../theme/theme"
import type { HERMIT_CRABS } from "./island-layout"

// Where things are at a given time, in seconds since the scene started. These functions know
// nothing of React or three.js, so they are tested without a browser or a real clock.

const TURN = 2 * Math.PI

// A picture that comes late, after the tab was hidden for example, must not make things jump.
const LONGEST_STEP = 0.1

export function advanceTime(time: number, elapsed: number) {
	return time + Math.min(elapsed, LONGEST_STEP)
}

export type SceneClock = {
	time: number
	// The Theme on screen, unknown before the first picture.
	theme: Theme | undefined
	// The scene time at which it was shown, and the angle of the view then, as the View of
	// view-angle.ts counts it (plan 004, D3).
	themeStart: number
	viewAngle: number
}

export const START_OF_CLOCK: SceneClock = {
	time: 0,
	theme: undefined,
	themeStart: 0,
	viewAngle: 0,
}

export function advanceClock(
	clock: SceneClock,
	{
		elapsed,
		isPaused,
		theme,
		viewAngle,
	}: { elapsed: number; isPaused: boolean; theme: Theme; viewAngle: number },
): SceneClock {
	const time = isPaused ? clock.time : advanceTime(clock.time, elapsed)
	return theme === clock.theme
		? { ...clock, time }
		: { time, theme, themeStart: time, viewAngle }
}

// Angles in radians. At heading 0, the nose points towards the starting view of spec 001; it grows
// as the seaplane turns to its left. A positive bank leans to the left.
export type SeaplanePlace = {
	x: number
	y: number
	z: number
	heading: number
	// Positive when the nose points up.
	pitch: number
	bank: number
	// How much the water carries it, from 0 (in the air) to 1.
	afloat: number
	isEngineRunning: boolean
}

// Tom adjusts these by eye (plan 004, D2).
const FLIGHT_RADIUS = 12
const FLIGHT_HEIGHT = 7
const SECONDS_PER_CIRCLE = 40
const FLIGHT_BANK = 0.26
// Where the circle starts, from the direction of the viewer: on the far side of the island, a little
// to the right. The seaplane then crosses the view from right to left, above the volcano.
const FLIGHT_START = Math.PI - 0.5

// Slow waves that never line up: the air lifts the seaplane and rocks it, and no two turns are the
// same. "size" is in scene units for the height, in radians for the bank.
type AirWave = { size: number; seconds: number; shift: number }
const LIFTS: readonly AirWave[] = [
	{ size: 0.48, seconds: 8.7, shift: 0.4 },
	{ size: 0.2, seconds: 5.1, shift: 3.6 },
]
const ROCKING: readonly AirWave[] = [
	{ size: 0.08, seconds: 6.7, shift: 1.1 },
	{ size: 0.045, seconds: 3.9, shift: 4.2 },
]

function waveAt(waves: readonly AirWave[], time: number) {
	return waves.reduce(
		(sum, { size, seconds, shift }) =>
			sum + size * Math.sin((time / seconds) * TURN + shift),
		0,
	)
}

// How fast a wave rises at that moment, per second.
function riseAt(waves: readonly AirWave[], time: number) {
	return waves.reduce(
		(sum, { size, seconds, shift }) =>
			sum +
			((size * TURN) / seconds) * Math.cos((time / seconds) * TURN + shift),
		0,
	)
}

const FLIGHT_SPEED = (TURN * FLIGHT_RADIUS) / SECONDS_PER_CIRCLE

// Where the seaplane is, in seconds since the Theme was shown. "viewAngle" is the angle of the view
// at that moment. It flies by Day only, for now.
export function seaplaneAt(
	theme: Theme,
	time: number,
	viewAngle: number,
): SeaplanePlace {
	if (theme !== "Day") {
		return {
			x: 0,
			y: 0,
			z: 0,
			heading: 0,
			pitch: 0,
			bank: 0,
			afloat: 0,
			isEngineRunning: false,
		}
	}
	const angle = viewAngle + FLIGHT_START + (time / SECONDS_PER_CIRCLE) * TURN
	return {
		x: Math.sin(angle) * FLIGHT_RADIUS,
		y: FLIGHT_HEIGHT + waveAt(LIFTS, time),
		z: Math.cos(angle) * FLIGHT_RADIUS,
		heading: angle + TURN / 4,
		// The nose points where the seaplane goes.
		pitch: Math.atan2(riseAt(LIFTS, time), FLIGHT_SPEED),
		bank: FLIGHT_BANK + waveAt(ROCKING, time),
		afloat: 0,
		isEngineRunning: true,
	}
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

// The bubble swells for most of its life, then flattens and leaves a ring that spreads.
const SWELLING = 0.8
const LARGEST_BUBBLE = 0.4

// The same number between 0 and 1 for the same bubble and the same life, always.
function scatter(index: number, life: number) {
	const number = Math.sin(index * 127.1 + life * 311.7) * 43_758.5453
	return number - Math.floor(number)
}

export function lavaBubbleAt(index: number, time: number): LavaBubble {
	const secondsPerLife = 4.63 + index * 0.57
	const lives = time / secondsPerLife + index * 0.37
	const number = Math.floor(lives)
	const life = lives - number

	const largest = LARGEST_BUBBLE * (0.65 + 0.35 * scatter(index, number + 0.3))
	// Each bubble keeps to its own side of the crater, so that they seldom meet.
	const angle = ((index + scatter(index, number)) / LAVA_BUBBLES) * TURN
	const distance = 0.57 * Math.sqrt(scatter(index, number + 0.6))

	const growth = Math.min(life / SWELLING, 1)
	const burst = Math.max((life - SWELLING) / (1 - SWELLING), 0)
	return {
		x: Math.cos(angle) * distance,
		z: Math.sin(angle) * distance,
		size: largest * (0.35 + 0.65 * growth),
		swell: burst > 0 ? Math.max(1 - burst * 3, 0) : growth ** 0.8,
		burst,
	}
}

export const FOAM_FACETS = 26

// How bright a facet of the foam is at the foot of the waterfall, from 0 (gone) to 1.
export function foamAt(index: number, time: number) {
	const secondsPerSparkle = 2.3 + (index % 7) * 0.31
	const wave = Math.sin((time / secondsPerSparkle + index * 0.618) * TURN)
	const level = (wave + 1) / 2
	return level * level * (3 - 2 * level)
}

export const SMOKE_PUFFS = 4

// A puff of smoke, from the lava (life = 0) to where it vanishes (life = 1). Distances are from the
// middle of the lava. It slows down as it rises, and the wind carries it further and further.
export function smokePuffAt(life: number) {
	return {
		up: 0.1 + 3.6 * (life * 1.35 - 0.35 * life ** 2),
		drift: 1.3 * life ** 1.6,
		size: 0.5 + 0.6 * life,
		opacity: 0.65 * Math.max(0, Math.min(1, life * 5, (1 - life) * 1.7)),
	}
}
