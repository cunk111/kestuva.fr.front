import { existsSync } from "node:fs"
import { Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { findObjectId, OBJECT_IDS } from "./object-ids"
import { buildObject, hasGlass } from "./objects"

// The whole island may have 60 000, and an object is alone on its page. Fewer is also what makes it low-poly.
const MOST_TRIANGLES = 2_500

const cornersOf = (id: (typeof OBJECT_IDS)[number]) => {
	const position = buildObject(id).getAttribute("position")
	return Array.from({ length: position?.count ?? 0 }, (_, index) =>
		new Vector3().fromBufferAttribute(position, index),
	)
}

describe.each(OBJECT_IDS)("the object of %s", (id) => {
	it("is light enough for a phone", () => {
		const triangles = cornersOf(id).length / 3

		expect(triangles).toBeGreaterThan(0)
		expect(triangles).toBeLessThanOrEqual(MOST_TRIANGLES)
	})

	it("stays in the picture while it turns, and fills it", () => {
		const farthest = Math.max(...cornersOf(id).map((corner) => corner.length()))

		expect(farthest).toBeCloseTo(1, 5)
	})

	it("has its still picture (D19)", () => {
		expect(existsSync(`public/objects/${id}.webp`)).toBe(true)
	})
})

describe("findObjectId", () => {
	it.each([
		"spare-hook",
		"eye-patch",
		"wooden-leg",
		"bottle-of-rum",
		"treasure-map",
		"rum-compass",
		"secret-telling-parrot",
		"cutlass",
		"spyglass",
		"message-in-a-bottle",
		"black-flag",
		"empty-treasure-chest",
	])("finds the object of %s", (id) => {
		expect(findObjectId(id)).toBe(id)
	})

	it("finds none for a Product that has no object yet (AC3.5)", () => {
		expect(findObjectId("something-new")).toBeUndefined()
	})
})

describe("hasGlass", () => {
	it.each([
		["spare-hook", false],
		["message-in-a-bottle", true],
	])("tells if something shows through %s: %s", (productId, expected) => {
		const id = findObjectId(productId)

		expect(id !== undefined && hasGlass(buildObject(id))).toBe(expected)
	})
})
