import { Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { assemble, box, createRandom, pole } from "./low-poly"

const boundsOf = (geometry: ReturnType<typeof box>) => {
	geometry.computeBoundingBox()
	const { min, max } = geometry.boundingBox ?? {}
	return { min, max }
}

describe("low-poly", () => {
	it("places a box where it is asked", () => {
		const plank = box(createRandom(1), [2, 1, 1], "#a8713f", (object) => {
			object.position.set(5, 0, 0)
		})

		expect(boundsOf(plank)).toEqual({
			min: new Vector3(4, -0.5, -0.5),
			max: new Vector3(6, 0.5, 0.5),
		})
	})

	it.each([
		["up", new Vector3(0, 3, 0)],
		["sideways", new Vector3(3, 0, 0)],
	])("runs a pole from one point to another, %s", (_way, to) => {
		const { min, max } = boundsOf(
			pole(createRandom(1), new Vector3(), to, 0.1, "#a8713f"),
		)

		const length = Math.max(
			(max?.x ?? 0) - (min?.x ?? 0),
			(max?.y ?? 0) - (min?.y ?? 0),
		)
		expect(length).toBeCloseTo(3, 5)
	})

	it("gives the same shades at every visit", () => {
		const shades = () => {
			const random = createRandom(7)
			const parts = [1, 2].map(() =>
				box(random, [1, 1, 1], "#a8713f", () => {}),
			)
			return [...assemble(parts).getAttribute("color").array]
		}

		expect(shades()).toEqual(shades())
		expect(new Set(shades()).size).toBeGreaterThan(3)
	})
})
