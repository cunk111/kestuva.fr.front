import { describe, expect, it } from "vitest"
import { goToPorthole, leavePorthole, momentOf } from "./porthole-journey"
import { STARTING_HEIGHT, STARTING_VIEW } from "./view-angle"

const FULL_TURN = 2 * Math.PI
const at = (angle: number) => ({ ...STARTING_VIEW, angle })

describe("goToPorthole", () => {
	it.each([0, 1, 3, 5, 6.2])(
		"goes on in the direction of the slow turn, from %f to the front of the hut (AC2.1)",
		(angle) => {
			const journey = goToPorthole(at(angle), 0, STARTING_HEIGHT)
			const end = momentOf({ ...journey, elapsed: journey.seconds })

			expect(journey.turn).toBeGreaterThanOrEqual(FULL_TURN / 4)
			expect(journey.seconds).toBeGreaterThanOrEqual(2)
			expect(journey.seconds).toBeLessThanOrEqual(3.5)
			expect(Math.sin(end.angle)).toBeCloseTo(0)
			expect(Math.cos(end.angle)).toBeCloseTo(1)
			expect(end).toMatchObject({ framing: 1, isOver: true })
		},
	)

	it("starts where the view is, tilted or not, and fills the ring without going back (AC2.2)", () => {
		const journey = goToPorthole({ ...at(2), height: 1.2 }, 0, STARTING_HEIGHT)
		const framings = Array.from(
			{ length: 21 },
			(_, step) =>
				momentOf({ ...journey, elapsed: (journey.seconds * step) / 20 })
					.framing,
		)

		expect(momentOf(journey)).toEqual({
			angle: 2,
			height: 1.2,
			framing: 0,
			isOver: false,
		})
		expect(framings).toEqual([...framings].sort((a, b) => a - b))
	})
})

describe("leavePorthole", () => {
	it("empties the ring from where it stopped, in about 1 second, without turning the view (AC4.1, AC4.2)", () => {
		const journey = leavePorthole(at(4), 0.6, false)

		expect(momentOf(journey).framing).toBeCloseTo(0.6)
		expect(Math.abs(journey.seconds - 1)).toBeLessThan(0.2)
		expect(momentOf({ ...journey, elapsed: 60 })).toMatchObject({
			angle: 4,
			framing: 0,
			isOver: true,
		})
	})

	it("takes about 1.5 seconds after signing in (spec 009, AC1.7)", () => {
		const { seconds } = leavePorthole(at(4), 1, true)

		expect(seconds).toBeGreaterThanOrEqual(1.3)
		expect(seconds).toBeLessThanOrEqual(1.7)
	})
})
