import { describe, expect, it } from "vitest"
import { stepForTap } from "./edge-tap"

const PHONE = { width: 400, height: 800 }

describe("stepForTap", () => {
	it.each([
		{ edge: "left", x: 20, y: 400, step: { turn: -1, tilt: 0 } },
		{ edge: "right", x: 380, y: 400, step: { turn: 1, tilt: 0 } },
		{ edge: "top", x: 200, y: 40, step: { turn: 0, tilt: 1 } },
		{ edge: "bottom", x: 200, y: 760, step: { turn: 0, tilt: -1 } },
	])("asks for one step towards the $edge edge", ({ x, y, step }) => {
		expect(stepForTap({ x, y }, PHONE)).toEqual(step)
	})

	it("does nothing in the middle, on the island", () => {
		expect(stepForTap({ x: 200, y: 400 }, PHONE)).toBeUndefined()
		expect(stepForTap({ x: 110, y: 590 }, PHONE)).toBeUndefined()
	})

	it("chooses the nearest edge in a corner", () => {
		expect(stepForTap({ x: 10, y: 100 }, PHONE)?.turn).toBe(-1)
		expect(stepForTap({ x: 90, y: 10 }, PHONE)?.tilt).toBe(1)
	})
})
