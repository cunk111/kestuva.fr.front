import { describe, expect, it } from "vitest"
import {
	advanceView,
	dragTilt,
	dragView,
	STARTING_VIEW,
	stepView,
	tiltLimit,
	tiltView,
} from "./view-angle"

const DEGREE = Math.PI / 180
const FULL_TURN = 2 * Math.PI

// Long enough for a step to end, in pictures a sixtieth of a second apart.
function settle(view: typeof STARTING_VIEW, isPaused = true) {
	let settled = view
	for (let picture = 0; picture < 180; picture += 1) {
		settled = advanceView(settled, 1 / 60, isPaused)
	}
	return settled
}

// How far apart two angles are on the circle: 0 and a full turn are the same place.
function gap(one: number, other: number) {
	const apart = Math.abs(one - other) % FULL_TURN
	return Math.min(apart, FULL_TURN - apart)
}

describe("stepView", () => {
	it.each([
		{ steps: 1, degrees: 45 },
		{ steps: -1, degrees: -45 },
	])(
		"turns by $degrees degrees for $steps step (AC6.4)",
		({ steps, degrees }) => {
			const { angle } = settle(stepView(STARTING_VIEW, steps))
			expect(gap(angle, degrees * DEGREE)).toBeCloseTo(0, 6)
			expect(gap(angle, 0)).toBeCloseTo(45 * DEGREE, 6)
		},
	)

	it("comes back to where it started after eight steps (AC6.2)", () => {
		let view = STARTING_VIEW
		const visited: number[] = []
		for (let step = 0; step < 8; step += 1) {
			view = settle(stepView(view, 1))
			visited.push(view.angle)
		}
		expect(gap(view.angle, STARTING_VIEW.angle)).toBeCloseTo(0, 6)
		expect(new Set(visited.map((angle) => angle.toFixed(3))).size).toBe(8)
		for (const angle of visited) {
			expect(angle).toBeGreaterThanOrEqual(0)
			expect(angle).toBeLessThan(FULL_TURN)
		}
	})

	it("adds up steps asked for before the first one ends", () => {
		const view = stepView(stepView(stepView(STARTING_VIEW, 1), 1), 1)
		expect(settle(view).angle).toBeCloseTo(135 * DEGREE, 6)
	})

	it("glides to its new place instead of jumping", () => {
		const { angle } = advanceView(stepView(STARTING_VIEW, 1), 1 / 60, true)
		expect(angle).toBeGreaterThan(0)
		expect(angle).toBeLessThan(15 * DEGREE)
	})
})

describe("a step on a slow device", () => {
	it("ends in five pictures, however late they come", () => {
		let view = stepView(STARTING_VIEW, 1)
		for (let picture = 0; picture < 5; picture += 1) {
			view = advanceView(view, 1 / 2, true)
		}
		expect(view).toMatchObject({ stepLeft: 0 })
		expect(view.angle).toBeCloseTo(45 * DEGREE, 6)
	})

	it("glides too after a long time without a picture, when paused", () => {
		const { angle } = advanceView(stepView(STARTING_VIEW, 1), 60, true)
		expect(angle).toBeGreaterThan(0)
		expect(angle).toBeLessThan(15 * DEGREE)
	})
})

describe("dragView", () => {
	it("follows the pointer: a drag to the right shows the left side (AC6.1)", () => {
		const { angle } = dragView(STARTING_VIEW, 50, 200)
		expect(gap(angle, -0.25)).toBeCloseTo(0, 6)
		expect(gap(angle, 0)).toBeCloseTo(0.25, 6)
	})

	it("takes over from a step that has not ended", () => {
		const view = dragView(stepView(STARTING_VIEW, 1), -20, 200)
		expect(settle(view).angle).toBeCloseTo(0.1, 6)
	})
})

describe("advanceView", () => {
	it("turns all the way round in 2 minutes when left alone (AC6.7)", () => {
		expect(settle(STARTING_VIEW, false).angle).toBeCloseTo(9 * DEGREE, 6)
	})

	it("does not turn on its own while paused, and does again after (AC6.12)", () => {
		const paused = settle(STARTING_VIEW)
		expect(paused.angle).toBe(STARTING_VIEW.angle)
		expect(settle(paused, false).angle).toBeCloseTo(9 * DEGREE, 6)
	})

	it.each([
		{ by: "a drag", turn: () => dragView(STARTING_VIEW, 10, 200) },
		{ by: "a step", turn: () => stepView(STARTING_VIEW, 1) },
	])("never turns on its own again after $by (AC6.11, AC6.12)", ({ turn }) => {
		const settled = settle(turn())
		expect(settled.angle).not.toBe(STARTING_VIEW.angle)
		expect(settle(settled, false).angle).toBe(settled.angle)
	})

	it("keeps turning on its own after a press that does not move", () => {
		const view = dragView(STARTING_VIEW, 0, 200)
		expect(settle(view, false).angle).toBeCloseTo(9 * DEGREE, 6)
	})

	it("does not jump after a long time without a picture", () => {
		expect(advanceView(STARTING_VIEW, 60, false).angle).toBeLessThan(DEGREE)
	})
})

describe("tiltView", () => {
	it("tilts up by 10 degrees for one step, from 19.5 to 29.5 (AC4.3, AC4.7)", () => {
		expect(STARTING_VIEW.height).toBeCloseTo(19.5 * DEGREE, 9)
		expect(settle(tiltView(STARTING_VIEW, 1)).height).toBeCloseTo(
			29.5 * DEGREE,
			6,
		)
		expect(settle(tiltView(STARTING_VIEW, -1)).height).toBeCloseTo(
			9.5 * DEGREE,
			6,
		)
	})

	it("never goes above 89 degrees or below 5, however many steps are taken (AC4.2)", () => {
		let up = STARTING_VIEW
		let down = STARTING_VIEW
		for (let step = 0; step < 12; step += 1) {
			up = settle(tiltView(up, 1))
			down = settle(tiltView(down, -1))
			expect(up.height).toBeLessThanOrEqual(89 * DEGREE + 1e-9)
			expect(down.height).toBeGreaterThanOrEqual(5 * DEGREE - 1e-9)
		}
		expect(up.height).toBeCloseTo(89 * DEGREE, 6)
		expect(down.height).toBeCloseTo(5 * DEGREE, 6)
		expect(settle(tiltView(STARTING_VIEW, 20)).height).toBeCloseTo(
			89 * DEGREE,
			6,
		)
	})

	it("glides to its new height instead of jumping", () => {
		const { height } = advanceView(tiltView(STARTING_VIEW, 1), 1 / 60, true)
		expect(height).toBeGreaterThan(19.5 * DEGREE)
		expect(height).toBeLessThan(25 * DEGREE)
	})

	it("goes on while paused (AC4.6)", () => {
		expect(settle(tiltView(STARTING_VIEW, 1), true).height).toBeCloseTo(
			29.5 * DEGREE,
			6,
		)
	})

	it("does not end the slow turn, which goes on during the tilt (AC4.9)", () => {
		const tilted = settle(tiltView(STARTING_VIEW, 1), false)
		expect(tilted.angle).toBeCloseTo(9 * DEGREE, 6)
		expect(settle(tilted, false).angle).toBeCloseTo(18 * DEGREE, 6)
	})

	it("turns and tilts at the same time", () => {
		const view = settle(tiltView(stepView(STARTING_VIEW, 1), 1))
		expect(view.angle).toBeCloseTo(45 * DEGREE, 6)
		expect(view.height).toBeCloseTo(29.5 * DEGREE, 6)
	})

	it("keeps its height when the view turns", () => {
		const tilted = settle(tiltView(STARTING_VIEW, 1))
		expect(settle(stepView(tilted, 1)).height).toBeCloseTo(29.5 * DEGREE, 6)
		expect(dragView(tilted, 30, 200).height).toBeCloseTo(29.5 * DEGREE, 6)
	})
})

describe("dragTilt", () => {
	it("follows the pointer: a drag down raises the view (AC4.1)", () => {
		const view = dragTilt(STARTING_VIEW, 50, 200)
		expect(view.height).toBeCloseTo(19.5 * DEGREE + 0.25, 6)
		expect(view.angle).toBe(STARTING_VIEW.angle)
		expect(dragTilt(STARTING_VIEW, -50, 200).height).toBeCloseTo(
			19.5 * DEGREE - 0.25,
			6,
		)
	})

	it("stops at 5 and 89 degrees (AC4.2)", () => {
		expect(dragTilt(STARTING_VIEW, 10_000, 200).height).toBeCloseTo(
			89 * DEGREE,
			9,
		)
		expect(dragTilt(STARTING_VIEW, -10_000, 200).height).toBeCloseTo(
			5 * DEGREE,
			9,
		)
	})

	it("does not end the slow turn (AC4.9)", () => {
		const view = dragTilt(STARTING_VIEW, 50, 200)
		expect(settle(view, false).angle).toBeCloseTo(9 * DEGREE, 6)
	})

	it("takes over from a tilt step that has not ended", () => {
		const view = dragTilt(tiltView(STARTING_VIEW, 1), 50, 200)
		expect(settle(view).height).toBeCloseTo(19.5 * DEGREE + 0.25, 6)
	})
})

describe("tiltLimit", () => {
	it("is none at the starting height", () => {
		expect(tiltLimit(STARTING_VIEW)).toBeUndefined()
	})

	it("is the limit the view is gliding to, before it gets there (D13)", () => {
		expect(tiltLimit(tiltView(STARTING_VIEW, 7))).toBe("highest")
		expect(tiltLimit(tiltView(STARTING_VIEW, -2))).toBe("lowest")
		expect(tiltLimit(tiltView(STARTING_VIEW, -1))).toBeUndefined()
	})

	it("is the limit a drag stops at", () => {
		expect(tiltLimit(dragTilt(STARTING_VIEW, 10_000, 200))).toBe("highest")
		expect(tiltLimit(dragTilt(STARTING_VIEW, -10_000, 200))).toBe("lowest")
	})
})
