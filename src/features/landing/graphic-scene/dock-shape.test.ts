import { describe, expect, it } from "vitest"
import { DECK_HEIGHT, dockPosts } from "./dock-shape"
import { DOCK, groundHeight, outlineRadius } from "./island-layout"
import { buildSeaFacets } from "./sea-facets"
import { THEME_SETTINGS } from "./theme-settings"

const posts = dockPosts()

const end = {
	x: DOCK.x + Math.sin(DOCK.rotation) * DOCK.length,
	z: DOCK.z + Math.cos(DOCK.rotation) * DOCK.length,
}

// The highest wave that can pass under the dock, in the roughest Theme.
const highestWave =
	Math.max(
		...buildSeaFacets()
			.flat()
			.filter(({ x, z }) => Math.hypot(x, z) < Math.hypot(end.x, end.z) + 1)
			.map(({ y }) => Math.abs(y)),
	) *
	Math.max(...Object.values(THEME_SETTINGS).map(({ sea }) => sea.waveHeight))

describe("dock", () => {
	it("stands on posts, in pairs, from the sand to its end (AC3.1)", () => {
		const left = posts.filter(({ side }) => side === -1)
		const right = posts.filter(({ side }) => side === 1)

		expect(left.length).toBeGreaterThanOrEqual(4)
		expect(right.map(({ along }) => along)).toEqual(
			left.map(({ along }) => along),
		)
		expect(left[0]?.along).toBeLessThan(0.5)
		expect(left.at(-1)?.along).toBeGreaterThan(DOCK.length - 0.5)
		expect(left.at(-1)?.along).toBeLessThan(DOCK.length)
		for (const [index, post] of left.slice(1).entries()) {
			expect(post.along - (left[index]?.along ?? 0)).toBeLessThan(2)
		}
	})

	it("has its posts against the edges of the deck", () => {
		expect(posts).not.toHaveLength(0)
		for (const { x, z, along } of posts) {
			const middle = {
				x: DOCK.x + Math.sin(DOCK.rotation) * along,
				z: DOCK.z + Math.cos(DOCK.rotation) * along,
			}
			const away = Math.hypot(x - middle.x, z - middle.z)
			expect(away).toBeGreaterThanOrEqual(DOCK.width / 2)
			expect(away).toBeLessThan(DOCK.width / 2 + 0.15)
		}
	})

	it("plants its posts in the sand, or so deep that no wave shows their feet", () => {
		expect(posts).not.toHaveLength(0)
		for (const post of posts) {
			const isInTheSea =
				Math.hypot(post.x, post.z) >
				outlineRadius(Math.atan2(post.z, post.x)) + 0.4
			expect(post.bottom).toBeLessThan(
				isInTheSea ? -highestWave - 0.2 : groundHeight(post) - 0.15,
			)
			expect(post.top).toBeGreaterThan(DECK_HEIGHT)
		}
	})

	it("holds its deck just above the sand, and above the highest wave", () => {
		expect(DECK_HEIGHT).toBeGreaterThan(groundHeight(DOCK) + 0.05)
		expect(DECK_HEIGHT).toBeLessThan(groundHeight(DOCK) + 0.3)
		expect(DECK_HEIGHT).toBeGreaterThan(highestWave + 0.2)
	})
})
