import {
	Color,
	DoubleSide,
	Mesh,
	MeshBasicMaterial,
	Raycaster,
	SRGBColorSpace,
	Vector3,
} from "three"
import { expect, it } from "vitest"
import { buildTreasureMap } from "./treasure-map"

const map = new Mesh(
	buildTreasureMap(),
	new MeshBasicMaterial({ side: DoubleSide }),
)

// How many of the points looked at, from behind, are dark enough to be ink and not paper.
function inkBehind(fromX: number, toX: number) {
	const color = map.geometry.getAttribute("color")
	let ink = 0
	for (let x = fromX; x <= toX; x += 0.03) {
		for (let y = -0.7; y <= 0.7; y += 0.03) {
			const ray = new Raycaster(new Vector3(x, y, -5), new Vector3(0, 0, 1))
			const [hit] = ray.intersectObject(map)
			if (hit?.face) {
				const seen = new Color().fromBufferAttribute(color, hit.face.a)
				ink += seen.getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace).l < 0.4 ? 1 : 0
			}
		}
	}
	return ink
}

it("has a shopping list on its back, next to the roll", () => {
	expect(inkBehind(-0.85, 0.15)).toBeGreaterThan(20)
})

it("has a small drawing on its back, under the torn corner", () => {
	expect(inkBehind(0.35, 1.1)).toBeGreaterThan(20)
})
