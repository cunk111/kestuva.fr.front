import { describe, expect, it } from "vitest"
import { createRandom } from "@/features/low-poly/low-poly"
import {
	countSootBalls,
	createSootBalls,
	flee,
	type Place,
	poseOf,
	type SootBall,
} from "./fleeing"

const COMPUTER: Place = {
	width: 1440,
	height: 900,
	x: -300,
	y: 0,
	diameter: 560,
}
const PHONE: Place = { width: 390, height: 844, x: 0, y: 130, diameter: 350 }

const STEP = 1 / 30

// Each moment of the flight, until "seconds".
function run(seed: number, place: Place, seconds: number) {
	const random = createRandom(seed)
	let balls = createSootBalls(countSootBalls(place), random)
	const moments: { time: number; balls: SootBall[] }[] = []
	for (let time = STEP; time <= seconds; time += STEP) {
		balls = balls.map((ball) => flee(ball, time, STEP, place, random))
		moments.push({ time, balls })
	}
	return moments
}

describe("countSootBalls", () => {
	it.each([
		{ on: "a phone", width: 390, height: 844, count: 13 },
		{ on: "a laptop", width: 1280, height: 720, count: 21 },
		{ on: "a very large screen", width: 3840, height: 2160, count: 22 },
	])("gives $count on $on", ({ width, height, count }) => {
		expect(countSootBalls({ width, height })).toBe(count)
	})
})

describe.each([
	{ on: "a computer", place: COMPUTER },
	{ on: "a phone", place: PHONE },
])("the flight of the Soot balls on $on (AC2.2)", ({ place }) => {
	it("ends with nobody on the page, whatever the seed", () => {
		for (let seed = 1; seed <= 200; seed += 1) {
			const last = run(seed, place, 15).at(-1)
			expect(last?.balls.filter((ball) => !ball.hasLeft)).toEqual([])
		}
	})

	it("makes each of them stop, or change its direction", () => {
		for (let seed = 1; seed <= 200; seed += 1) {
			const moments = run(seed, place, 8)
			const count = moments[0]?.balls.length ?? 0
			for (let index = 0; index < count; index += 1) {
				const ball = moments.map(({ balls }) => balls[index])
				const headings = ball.map((moment) => moment?.heading ?? 0)
				const turn = Math.max(...headings) - Math.min(...headings)
				expect(ball.some((moment) => moment?.isStopped) || turn > 0.1).toBe(
					true,
				)
			}
		}
	})
})

describe("a Soot ball", () => {
	const isShown = (ball: SootBall, time: number) =>
		poseOf(ball, time, COMPUTER).isVisible

	it("waits until the chest is open (AC2.2)", () => {
		const moments = run(5, COMPUTER, 1)

		for (const { time, balls } of moments) {
			expect(balls.some((ball) => isShown(ball, time))).toBe(false)
		}
	})

	it("comes out one after the other, from the chest", () => {
		const shownAt = (time: number) => {
			const moment = run(5, COMPUTER, time).at(-1)
			return moment?.balls.filter((ball) => isShown(ball, moment.time)) ?? []
		}
		const few = shownAt(1.4)
		expect(few.length).toBeGreaterThan(0)
		expect(few.length).toBeLessThan(shownAt(2.5).length)

		for (const ball of few) {
			const { x, y } = poseOf(ball, 1.4, COMPUTER)
			expect(Math.hypot(x - COMPUTER.x, y - COMPUTER.y)).toBeLessThan(
				COMPUTER.diameter / 2,
			)
		}
	})

	it("spreads over the page, each its own way (AC2.2)", () => {
		const moment = run(5, COMPUTER, 4).at(-1)
		const sides = new Set(moment?.balls.map(({ x, y }) => `${x > 0} ${y > 0}`))

		expect(sides.size).toBe(4)
	})

	it("is gone for good once it is out of the window", () => {
		const moment = run(5, COMPUTER, 15).at(-1)
		const [ball] = moment?.balls ?? []
		if (ball === undefined) {
			throw new Error("There is no Soot ball.")
		}

		expect(isShown(ball, 15)).toBe(false)
		expect(flee(ball, 16, STEP, COMPUTER, createRandom(1))).toBe(ball)
	})
})
