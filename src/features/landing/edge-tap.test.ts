import { describe, expect, it } from "vitest"
import { stepForTap } from "./edge-tap"

const SCREENS = [
	{ name: "a phone", screen: { width: 400, height: 800 } },
	{ name: "a wide screen", screen: { width: 1600, height: 900 } },
]

describe.each(SCREENS)("stepForTap, on $name", ({ screen }) => {
	// Places are shares of the screen, from its top left corner.
	const tapAt = (across: number, down: number) =>
		stepForTap({ x: across * screen.width, y: down * screen.height }, screen)

	it.each([
		{ edge: "left", across: 0.05, down: 0.5, step: { turn: -1, tilt: 0 } },
		{ edge: "right", across: 0.95, down: 0.5, step: { turn: 1, tilt: 0 } },
		{ edge: "top", across: 0.5, down: 0.05, step: { turn: 0, tilt: 1 } },
		{ edge: "bottom", across: 0.5, down: 0.95, step: { turn: 0, tilt: -1 } },
	])(
		"asks for one step towards the $edge edge (AC3.1, AC3.2)",
		({ across, down, step }) => {
			expect(tapAt(across, down)).toEqual(step)
		},
	)

	it("counts the outer quarter of the screen as the edge, and does nothing in the middle (AC3.3)", () => {
		expect(tapAt(0.24, 0.5)).toEqual({ turn: -1, tilt: 0 })
		expect(tapAt(0.5, 0.76)).toEqual({ turn: 0, tilt: -1 })
		expect(tapAt(0.5, 0.5)).toBeUndefined()
		expect(tapAt(0.26, 0.74)).toBeUndefined()
	})

	it("chooses the nearest edge in a corner", () => {
		expect(tapAt(0.02, 0.12)).toEqual({ turn: -1, tilt: 0 })
		expect(tapAt(0.12, 0.02)).toEqual({ turn: 0, tilt: 1 })
		expect(tapAt(0.98, 0.88)).toEqual({ turn: 1, tilt: 0 })
		expect(tapAt(0.88, 0.98)).toEqual({ turn: 0, tilt: -1 })
	})
})
