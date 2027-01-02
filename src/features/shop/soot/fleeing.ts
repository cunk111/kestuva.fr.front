import { between, type Random } from "@/features/low-poly/low-poly"

// The flight of the Soot balls, step by step (plan 011, D8). They flee as cockroaches do: a dash, a sudden
// stop, another direction. The pace is the one of the trial that Tom approved. In pixels from the middle of
// the window, y goes up. Times are in seconds, directions in radians.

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

const MOST = 22
const PIXELS_FOR_ONE_MORE = 75_000
// Spreads the directions evenly around the chest, whatever their number.
const GOLDEN_ANGLE = 2.4
// From this age on, a ball stops no more and turns less, so that nobody stays behind.
const HURRIES_AT = 4.5

// A few more of them on a larger screen.
export function countSootBalls({
	width,
	height,
}: Pick<Place, "width" | "height">) {
	return Math.round(Math.min(MOST, 9 + (width * height) / PIXELS_FOR_ONE_MORE))
}

export function createSootBalls(count: number, random: Random): SootBall[] {
	const first = between(random, 0, 2 * Math.PI)
	return Array.from({ length: count }, (_, index) => {
		const flees = first + index * GOLDEN_ANGLE + between(random, -0.4, 0.4)
		return {
			size: between(random, 0.65, 1.2),
			pace: between(random, 0.75, 1.25),
			leavesAt: 1.05 + (index / count) * 1.5 + between(random, 0, 0.15),
			flees,
			wants: flees,
			heading: flees,
			speed: 0,
			isStopped: false,
			changesAt: 0,
			x: 0,
			y: 0,
			steps: between(random, 0, 6),
			hasLeft: false,
		}
	})
}

// Half of its height, in pixels.
function radiusOf(ball: SootBall, { diameter }: Place) {
	return Math.min(diameter * 0.051, 26) * ball.size
}

// 0 when it comes out, 1 once it is on the page.
function outAt(ball: SootBall, time: number) {
	return Math.min(Math.max((time - ball.leavesAt) / 0.4, 0), 1)
}

function positionAt(ball: SootBall, time: number, place: Place) {
	const jump = Math.sin(outAt(ball, time) * Math.PI) * 0.1
	return {
		x: place.x + ball.x,
		y: place.y + ball.y + place.diameter * (0.034 + jump),
	}
}

// The same ball "step" seconds later, at "time". A short step is better: 1/30 or less.
export function flee(
	ball: SootBall,
	time: number,
	step: number,
	place: Place,
	random: Random,
): SootBall {
	const age = time - ball.leavesAt
	if (age <= 0 || ball.hasLeft) {
		return ball
	}
	const next = { ...ball }
	if (age >= ball.changesAt) {
		// Never two stops in a row.
		next.isStopped =
			!ball.isStopped && age > 0.5 && age < HURRIES_AT && random() < 0.4
		next.changesAt =
			age +
			(next.isStopped
				? between(random, 0.15, 0.55)
				: between(random, 0.25, 0.8))
		const strays = age < HURRIES_AT ? 1.25 : 0.375
		next.wants = ball.flees + between(random, -strays, strays)
	}
	const cruise = Math.hypot(place.width, place.height) * 0.15 * ball.pace
	const radius = radiusOf(ball, place)
	next.heading += (next.wants - ball.heading) * Math.min(1, step * 7)
	next.speed +=
		((next.isStopped ? 0 : cruise) - ball.speed) * Math.min(1, step * 12)
	next.x += Math.cos(next.heading) * next.speed * step
	next.y += Math.sin(next.heading) * next.speed * step
	next.steps += (next.speed / radius) * step * 3
	const { x, y } = positionAt(next, time, place)
	next.hasLeft =
		Math.abs(x) > place.width / 2 + radius * 2 ||
		Math.abs(y) > place.height / 2 + radius * 2
	return next
}

// How to draw it: it looks where it goes, and waddles.
export function poseOf(ball: SootBall, time: number, place: Place) {
	const age = time - ball.leavesAt
	const radius = radiusOf(ball, place)
	const { x, y } = positionAt(ball, time, place)
	const rotation: [number, number, number] = [
		-Math.sin(ball.heading) * 0.3,
		Math.cos(ball.heading) * 0.65,
		Math.sin(ball.steps) * 0.16,
	]
	return {
		isVisible: age > 0 && !ball.hasLeft,
		x,
		y: y + Math.abs(Math.sin(ball.steps)) * radius * 0.16,
		scale: radius * (0.35 + 0.65 * outAt(ball, time)),
		rotation,
		isBlinking: Math.sin(age * 3.1 + ball.pace * 20) > 0.96,
	}
}
