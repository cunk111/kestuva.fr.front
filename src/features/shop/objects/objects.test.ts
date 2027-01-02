import { existsSync } from "node:fs"
import { Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { buildDeadLeaf } from "./dead-leaf"
import { buildChestParts } from "./empty-treasure-chest"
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

describe("the Sea chest", () => {
	it("is the empty treasure chest in two parts, and fits in the scene once closed (plan 011, D13)", () => {
		const { box, lid, hinge } = buildChestParts()
		lid.translate(...hinge)
		const farthest = [box, lid].map((part) => {
			const position = part.getAttribute("position")
			return Math.max(
				...Array.from({ length: position.count }, (_, index) =>
					new Vector3().fromBufferAttribute(position, index).length(),
				),
			)
		})

		expect(Math.max(...farthest)).toBeGreaterThan(0.9)
		expect(Math.max(...farthest)).toBeLessThan(1.1)
	})

	it.each(["sea-chest-closed", "empty-treasure-chest-closed"])(
		"has its still picture, %s (plan 011, D9)",
		(name) => {
			expect(existsSync(`public/objects/${name}.webp`)).toBe(true)
		},
	)
})

describe("the dead leaf", () => {
	it("is a flat and light thing", () => {
		const leaf = buildDeadLeaf()
		leaf.computeBoundingBox()
		const size = leaf.boundingBox?.getSize(new Vector3())

		expect(size?.y).toBeGreaterThan(2)
		expect(size?.z).toBeLessThan(0.5)
		expect(leaf.getAttribute("position").count / 3).toBeLessThan(100)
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
