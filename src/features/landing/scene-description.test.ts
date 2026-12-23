import { describe, expect, it } from "vitest"
import { describeScene, SCENE_DESCRIPTIONS } from "./scene-description"
import type { Sky } from "./theme/resolve-sky"

function moon(phase: number): Sky {
	return { kind: "moon", phase, litSide: "right" }
}

const DUSK_SUN: Sky = { kind: "sun", azimuth: 300, height: -1.5, isLow: false }
const DAY_SUN: Sky = { kind: "sun", azimuth: 180, height: 60, isLow: false }

describe("describeScene", () => {
	it.each([
		[0.04, "thin waxing crescent moon"],
		[0.15, "waxing crescent moon"],
		[0.25, "waxing half moon"],
		[0.38, "waxing gibbous moon"],
		[0.5, "full moon"],
		[0.62, "waning gibbous moon"],
		[0.75, "waning half moon"],
		[0.85, "waning crescent moon"],
		[0.96, "thin waning crescent moon"],
	])(
		"names the moon of phase %s at Night: a %s (spec 002, AC2.3)",
		(phase, name) => {
			expect(describeScene("Night", moon(phase))).toContain(` ${name} `)
		},
	)

	it("names the sliver of the sun at Dusk (spec 002, AC1.3)", () => {
		expect(describeScene("Dusk", DUSK_SUN)).toMatch(/sliver of the sun/)
	})

	it("names no moon by Day or at Dusk, and no sun by Day, which the view does not show", () => {
		expect(describeScene("Day", DAY_SUN)).not.toMatch(/moon|sun/)
		expect(describeScene("Dusk", DUSK_SUN)).not.toMatch(/moon/)
	})

	it.each([
		{ theme: "Day", sky: DAY_SUN },
		{ theme: "Dusk", sky: DUSK_SUN },
		{ theme: "Night", sky: moon(0.5) },
	] as const)(
		"mentions the volcano and its lava, the waterfall, the lake and the dock in the $theme Theme, with and without a sky (spec 003, AC6.3)",
		({ theme, sky }) => {
			for (const description of [
				describeScene(theme, sky),
				describeScene(theme),
			]) {
				for (const thing of ["volcano", "lava", "waterfall", "lake", "dock"]) {
					expect(description).toMatch(new RegExp(`\\b${thing}\\b`))
				}
			}
		},
	)

	it("describes the island alone without a sky, as for the Fallback picture", () => {
		expect(describeScene("Night")).toBe(SCENE_DESCRIPTIONS.Night)
		expect(describeScene("Dusk")).toBe(SCENE_DESCRIPTIONS.Dusk)
	})

	it("still describes the island and its Theme with a sky", () => {
		expect(describeScene("Night", moon(0.5))).toMatch(/at night/)
		expect(describeScene("Night", moon(0.5))).toMatch(/zzzz/)
		expect(describeScene("Dusk", DUSK_SUN)).toMatch(/burning campfire/)
	})
})
