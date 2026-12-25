import type { Theme } from "../theme/theme"
import { cavePoint, FRONT } from "./cave-shape"
import {
	type HERMIT_CRABS,
	LAKE,
	LAKE_LEVEL,
	MOORING,
	VOLCANO,
} from "./island-layout"
import { ALONGSIDE, type LandingPath, landingPath } from "./landing-path"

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
	// How much the water carries it, from 0 (in the air) to 1. Its height, pitch and bank are then those
	// of a flat sea: sea-waves.ts adds the waves.
	afloat: number
	isEngineRunning: boolean
}

// Tom adjusts these by eye (plan 004, D2).
export const FLIGHT_RADIUS = 12
export const FLIGHT_HEIGHT = 7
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

// A circle takes the same time at any distance, so the seaplane flies faster on a wider one.
function flyAroundTheIsland(
	time: number,
	viewAngle: number,
	radius: number,
	height: number,
): SeaplanePlace {
	const angle = viewAngle + FLIGHT_START + (time / SECONDS_PER_CIRCLE) * TURN
	return {
		x: Math.sin(angle) * radius,
		y: height + waveAt(LIFTS, time),
		z: Math.cos(angle) * radius,
		heading: angle + TURN / 4,
		// The nose points where the seaplane goes.
		pitch: Math.atan2(
			riseAt(LIFTS, time),
			(TURN * radius) / SECONDS_PER_CIRCLE,
		),
		bank: FLIGHT_BANK + waveAt(ROCKING, time),
		afloat: 0,
		isEngineRunning: true,
	}
}

// Tom adjusts these by eye (plan 004, D1), in seconds since the Dusk was shown: when the seaplane
// touches the water, when it lies beside the dock with its engine off, and when it is moored.
const TOUCHDOWN = 6.5
const ENGINE_STOPS = 21.5
const DRIFT_STARTS = 20.5
export const MOORED = 25.5

const APPROACH_HEIGHT = 4
const SLOWEST_APPROACH = 3.5
// How it slows down on the water: 1 would be a sudden stop, 2 a steady braking.
const BRAKING = 2.1
// The nose lifts for the touchdown, then comes down as the hull settles.
const NOSE_LIFT = 0.3
const NOSE_LIFT_STARTS = 3
const HULL_SETTLED = 11
// How much it leans, for each radian that it turns in two seconds, and when it levels its wing.
const APPROACH_BANK = 0.8
const LEVELS_ITS_WING = 2
// It comes to the dock tail first, or its float would catch the last post.
const DRIFT_YAW = 0.18

function between(from: number, to: number, time: number) {
	return Math.min(Math.max((time - from) / (to - from), 0), 1)
}

// The same, with a slow start and a slow end.
function eased(from: number, to: number, time: number) {
	const share = between(from, to, time)
	return share * share * (3 - 2 * share)
}

// The path is the same as long as the view the Dusk was shown with is: no need to work it out again
// for each picture.
let lastPath: { viewAngle: number; path: LandingPath } | undefined

function pathFrom(viewAngle: number) {
	if (lastPath?.viewAngle !== viewAngle) {
		lastPath = { viewAngle, path: landingPath(viewAngle) }
	}
	return lastPath.path
}

function landAndMoor(time: number, viewAngle: number): SeaplanePlace {
	const { at, run } = pathFrom(viewAngle)
	const secondsOnWater = ENGINE_STOPS - TOUCHDOWN
	const speed = Math.max(SLOWEST_APPROACH, (BRAKING * run) / secondsOnWater)
	// It touches the water at the speed it flies at, and stops beside the dock.
	const braking = (speed * secondsOnWater) / run
	const left = 1 - between(TOUCHDOWN, ENGINE_STOPS, time)
	const { x, z, heading } = at(
		time < TOUCHDOWN ? (time - TOUCHDOWN) * speed : run * (1 - left ** braking),
	)
	// How far it turns in two seconds, the last one and the next.
	const turning =
		at((time - TOUCHDOWN + 1) * speed).heading -
		at((time - TOUCHDOWN - 1) * speed).heading

	// The end of the dock is on its left: the last stretch is a slow drift to that side.
	const drift = eased(DRIFT_STARTS, MOORED, time)
	const inTheAir = 1 - between(0, TOUCHDOWN, time)
	const sinking = ((-1.6 * APPROACH_HEIGHT) / TOUCHDOWN) * inTheAir ** 0.6
	const noseLift =
		eased(NOSE_LIFT_STARTS, TOUCHDOWN, time) *
		(1 - eased(TOUCHDOWN, HULL_SETTLED, time))
	return {
		x: x + Math.cos(heading) * ALONGSIDE * drift,
		y: APPROACH_HEIGHT * inTheAir ** 1.6,
		z: z - Math.sin(heading) * ALONGSIDE * drift,
		heading: heading - DRIFT_YAW * driftYaw(drift, time),
		pitch: Math.atan2(sinking, speed) + NOSE_LIFT * noseLift,
		bank:
			(APPROACH_BANK * turning + waveAt(ROCKING, time)) *
			(1 - eased(LEVELS_ITS_WING, TOUCHDOWN, time)),
		afloat: eased(TOUCHDOWN, TOUCHDOWN + 2, time),
		isEngineRunning: time < ENGINE_STOPS,
	}
}

// Turns its nose away from the dock before the drift, and back in the last stretch only.
function driftYaw(drift: number, time: number) {
	return eased(DRIFT_STARTS - 3, DRIFT_STARTS, time) * (1 - drift ** 3)
}

// Where the seaplane is, in seconds since the Theme was shown. "viewAngle" is the angle of the view
// at that moment.
export function seaplaneAt(
	theme: Theme,
	time: number,
	viewAngle: number,
	// How far from the centre of the island, and how high, it flies by Day.
	flightRadius = FLIGHT_RADIUS,
	flightHeight = FLIGHT_HEIGHT,
): SeaplanePlace {
	switch (theme) {
		case "Day":
			return flyAroundTheIsland(time, viewAngle, flightRadius, flightHeight)
		case "Dusk":
			return landAndMoor(time, viewAngle)
		case "Night":
			return {
				...MOORING,
				y: 0,
				pitch: 0,
				bank: 0,
				afloat: 1,
				isEngineRunning: false,
			}
	}
}

// The same angles as those of the seaplane.
export type ParrotPlace = {
	x: number
	y: number
	z: number
	heading: number
	pitch: number
	bank: number
	// How high its wings are raised, as an angle: negative when they are down.
	flap: number
	// How far its wings are open, from 0 (folded along its body) to 1.
	spread: number
}

// Tom adjusts these by eye (plan 004, D7).
const PARROT_RADIUS = 3.4
const PARROT_HEIGHT = 5.9
const PARROT_SECONDS_PER_CIRCLE = 12
const PARROT_BANK = 0.35
// Both waves start at their lowest, to hide it better behind the volcano.
const PARROT_LIFTS: readonly AirWave[] = [
	{ size: 0.2, seconds: 4.3, shift: -Math.PI / 2 },
	{ size: 0.1, seconds: 2.7, shift: -Math.PI / 2 },
]
const SECONDS_PER_FLAP = 0.42

// Down at time 0, for the same reason.
function flapAt(time: number) {
	return 0.15 - 0.6 * Math.cos((time / SECONDS_PER_FLAP) * TURN)
}

const PARROT_SPEED = (TURN * PARROT_RADIUS) / PARROT_SECONDS_PER_CIRCLE

// It turns the other way round from the seaplane, and starts behind the volcano.
function circleTheVolcano(time: number, viewAngle: number): ParrotPlace {
	const angle = viewAngle + Math.PI - (time / PARROT_SECONDS_PER_CIRCLE) * TURN
	return {
		x: VOLCANO.x + Math.sin(angle) * PARROT_RADIUS,
		y: PARROT_HEIGHT + waveAt(PARROT_LIFTS, time),
		z: VOLCANO.z + Math.cos(angle) * PARROT_RADIUS,
		heading: angle - TURN / 4,
		pitch: Math.atan2(riseAt(PARROT_LIFTS, time), PARROT_SPEED),
		bank: -PARROT_BANK,
		flap: flapAt(time),
		spread: 1,
	}
}

// Tom adjusts these by eye (plan 004, D7): one loop in each stretch of this many seconds, at a
// moment that changes, and how long it lasts.
const SECONDS_PER_LOOP = 16
const LOOP_SECONDS = 4.6
const EARLIEST_LOOP = 3
const LATEST_LOOP = 11
// The loop goes out from the cave, over the lake. Distances are those of cave-shape.ts.
const LOOP_START = 1.35
const LOOP_LENGTH = 5.2
const LOOP_WIDTH = 3.9
const LOOP_RISE = 1.4
// Above the water that comes out of the cave.
const ABOVE_THE_SPRING = 0.33
const LOOP_BANK = 0.28
const STEEPEST_BANK = 0.8

// Where the loop goes, from 0 to 1: straight out of the cave, round, and straight back in.
function onLoop(share: number) {
	const turn = Math.min(Math.max(share, 0), 1) * Math.PI
	const out = Math.sin(turn)
	const away = LOOP_START + LOOP_LENGTH * out
	return {
		...cavePoint(
			LOOP_WIDTH * out ** 2 * Math.cos(turn),
			ABOVE_THE_SPRING + LOOP_RISE * out ** 2,
			away,
		),
		away,
	}
}

function flyOutOfTheCave(time: number): ParrotPlace | undefined {
	const loop = Math.floor(time / SECONDS_PER_LOOP)
	const start =
		EARLIEST_LOOP + (LATEST_LOOP - EARLIEST_LOOP) * scatter(40, loop)
	const progress = (time - loop * SECONDS_PER_LOOP - start) / LOOP_SECONDS
	if (progress < 0 || progress > 1) {
		return undefined
	}
	// It goes faster and faster: quickly back to its cave.
	const share = progress * (0.75 + 0.25 * progress)

	const { away, ...place } = onLoop(share)
	const headingOf = (from: number, to: number) => {
		const [a, b] = [onLoop(from), onLoop(to)]
		return {
			heading: Math.atan2(b.x - a.x, b.z - a.z),
			pitch: Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)),
		}
	}
	const { heading, pitch } = headingOf(share - 0.01, share + 0.01)
	const before = headingOf(share - 0.03, share - 0.01).heading
	const after = headingOf(share + 0.01, share + 0.03).heading
	// How sharply it turns, to its left when positive.
	const turning = Math.atan2(Math.sin(after - before), Math.cos(after - before))
	const bank = (LOOP_BANK * turning * 25) / LOOP_SECONDS
	return {
		...place,
		heading,
		pitch,
		bank: Math.min(Math.max(bank, -STEEPEST_BANK), STEEPEST_BANK),
		flap: flapAt(time),
		// Its open wings would not go through the opening.
		spread: eased(FRONT + 0.1, FRONT + 1.2, away),
	}
}

// Where the parrot is, in seconds since the Theme was shown, or undefined while it is out of sight:
// at Night, and at Dusk while it waits in its cave.
export function parrotAt(
	theme: Theme,
	time: number,
	viewAngle: number,
): ParrotPlace | undefined {
	switch (theme) {
		case "Day":
			return circleTheVolcano(time, viewAngle)
		case "Dusk":
			return flyOutOfTheCave(time)
		case "Night":
			return undefined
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

// The middle of the open water: the flank of the volcano covers the other side of the lake.
const FROM_THE_VOLCANO = 0.75
const volcanoToLake = Math.hypot(LAKE.x - VOLCANO.x, LAKE.z - VOLCANO.z)
const OPEN_WATER = {
	x: LAKE.x + ((LAKE.x - VOLCANO.x) / volcanoToLake) * FROM_THE_VOLCANO,
	z: LAKE.z + ((LAKE.z - VOLCANO.z) / volcanoToLake) * FROM_THE_VOLCANO,
}

export const FISH = 3

// Tom adjusts these by eye (plan 004, D6).
const SECONDS_PER_JUMP = 10
const JUMP_SECONDS = 1.3
const JUMP_HEIGHT = 1.3
const JUMP_LENGTH = 1.3
// Deep enough to be out of sight.
const FISH_DEPTH = 0.5
const RIPPLE_SECONDS = 2
// Of each 10 seconds, the part in which a jump may start.
const EARLIEST_JUMP = 2
const LATEST_JUMP = 7

export type FishPlace = {
	x: number
	y: number
	z: number
	heading: number
	// Positive when the nose points up.
	pitch: number
	// How far the ring has spread where the fish fell, from 0 (no ring) to 1 (gone).
	ripple: number
}

// The three fish take turns, in another order each time. "jump" counts the jumps of all of them.
function fishOf(jump: number) {
	const round = Math.floor(jump / FISH)
	const first = Math.floor(scatter(5, round) * FISH)
	const step = scatter(6, round) < 0.5 ? 1 : 2
	return (first + (jump % FISH) * step) % FISH
}

export function fishJumpAt(index: number, time: number): FishPlace {
	const jump = Math.floor(time / SECONDS_PER_JUMP)
	const start = EARLIEST_JUMP + (LATEST_JUMP - EARLIEST_JUMP) * scatter(7, jump)
	const seconds = time - jump * SECONDS_PER_JUMP - start
	const isItsTurn = fishOf(jump) === index
	const share = isItsTurn ? Math.min(Math.max(seconds / JUMP_SECONDS, 0), 1) : 0

	const heading = scatter(8, jump) * TURN
	const aside = scatter(9, jump) * TURN
	const rise = JUMP_HEIGHT + FISH_DEPTH
	// It is back at the level of the water a little before the end of its arc. From there it sinks
	// straight down, under the middle of its ring.
	const goesUnder = (1 + Math.sqrt(1 - FISH_DEPTH / rise)) / 2
	const along = JUMP_LENGTH * (Math.min(share, goesUnder) - 0.5)
	const sinceUnder = seconds - goesUnder * JUMP_SECONDS
	const hasRing = isItsTurn && sinceUnder > 0 && sinceUnder < RIPPLE_SECONDS
	return {
		x: OPEN_WATER.x + 0.3 * Math.sin(aside) + Math.sin(heading) * along,
		y: LAKE_LEVEL - FISH_DEPTH + rise * 4 * share * (1 - share),
		z: OPEN_WATER.z + 0.3 * Math.cos(aside) + Math.cos(heading) * along,
		heading,
		pitch: Math.atan2(4 * rise * (1 - 2 * share), JUMP_LENGTH),
		ripple: hasRing ? sinceUnder / RIPPLE_SECONDS : 0,
	}
}

export const HEARTS = 3

const HEART_SIZE = 0.27
const HEART_SECONDS = 6
const HEART_RISE = 2.1

// A heart of the Dusk: from the water up to where it has faded away, then nothing for a while.
export function heartAt(index: number, time: number) {
	const secondsPerLife = 13 + index * 1.7
	const lives = time / secondsPerLife + index * 0.31
	const number = Math.floor(lives)
	const life = ((lives - number) * secondsPerLife) / HEART_SECONDS

	const angle = scatter(index + 20, number) * TURN
	const distance = 0.8 * Math.sqrt(scatter(index + 30, number))
	const sway = 0.09 * Math.sin(life * 7 + index)
	return {
		x: OPEN_WATER.x + Math.cos(angle) * distance + sway,
		y: LAKE_LEVEL + HEART_RISE * life,
		z: OPEN_WATER.z + Math.sin(angle) * distance,
		size: HEART_SIZE,
		opacity: Math.max(0, Math.min(1, life * 6, (1 - life) * 2.5)),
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
