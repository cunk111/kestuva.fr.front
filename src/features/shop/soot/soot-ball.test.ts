import type { BufferGeometry } from "three"
import { describe, expect, it } from "vitest"
import { buildSootBody, buildSootEyes } from "./soot-ball"

function boundsOf(geometry: BufferGeometry) {
	geometry.computeBoundingBox()
	const box = geometry.boundingBox
	if (box === null) {
		throw new Error("The geometry is empty.")
	}
	return box
}

describe("the model of a Soot ball", () => {
	it("is light enough for 22 of them on a phone", () => {
		const triangles = [buildSootBody(), buildSootEyes()].reduce(
			(sum, part) => sum + part.getAttribute("position").count / 3,
			0,
		)

		expect(triangles).toBeGreaterThan(0)
		expect(triangles).toBeLessThan(250)
	})

	it("is a ball with spikes, of a radius of about 1", () => {
		const { min, max } = boundsOf(buildSootBody())

		expect(max.x).toBeGreaterThan(0.9)
		expect(max.x).toBeLessThan(1.5)
		expect(min.y).toBeGreaterThan(-1.5)
	})

	it("has two eyes of the same size, which close around their middle", () => {
		const { min, max } = boundsOf(buildSootEyes())

		expect(min.x).toBeCloseTo(-max.x, 5)
		expect(min.y).toBeCloseTo(-max.y, 5)
		expect(max.x).toBeGreaterThan(0.5)
	})
})
