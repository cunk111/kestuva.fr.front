import { Color } from "three"
import { describe, expect, it } from "vitest"
import type { Theme } from "../theme/theme"
import { THEME_SETTINGS } from "./theme-settings"

const THEMES: readonly Theme[] = ["Day", "Dusk", "Night"]

const lightness = (color: string) =>
	new Color(color).getHSL({ h: 0, s: 0, l: 0 }).l

describe("Theme settings", () => {
	it("light the campfire at Dusk only (AC2.6, AC2.7, AC2.11)", () => {
		expect(
			THEMES.filter((theme) => THEME_SETTINGS[theme].isCampfireLit),
		).toEqual(["Dusk"])
	})

	it('make "zzzz" rise at Night only (AC2.6, AC2.7, AC2.11)', () => {
		expect(
			THEMES.filter((theme) => THEME_SETTINGS[theme].isSomeoneAsleep),
		).toEqual(["Night"])
	})

	it("darken the sky from Day to Dusk to Night", () => {
		const [day = 0, dusk = 0, night = 0] = THEMES.map((theme) =>
			lightness(THEME_SETTINGS[theme].sky.top),
		)

		expect(dusk).toBeLessThan(day)
		expect(night).toBeLessThan(dusk)
	})

	it("light the scene from above in every Theme", () => {
		for (const theme of THEMES) {
			const { sun, sea } = THEME_SETTINGS[theme]
			expect(sun.direction[1]).toBeGreaterThan(0)
			expect(sea.glintDirection[1]).toBeGreaterThan(0)
		}
	})
})
