import { Color } from "three"
import { describe, expect, it } from "vitest"
import type { Sky } from "@/features/theme/resolve-sky"
import type { Theme } from "@/features/theme/theme"
import { THEME_SETTINGS, themeSettings } from "./theme-settings"

const THEMES: readonly Theme[] = ["Day", "Dusk", "Night"]

const lightness = (color: string) =>
	new Color(color).getHSL({ h: 0, s: 0, l: 0 }).l

const hue = (color: string) =>
	new Color(color).getHSL({ h: 0, s: 0, l: 0 }).h * 360

// How far a colour is from grey: the gap between its strongest and its weakest channel.
function chroma(color: string) {
	const { r, g, b } = new Color(color)
	return Math.max(r, g, b) - Math.min(r, g, b)
}

// How bright a colour looks, from 0 (black) to 1 (white). three.js keeps the channels of a colour
// linear, as the formula of WCAG 2 asks.
function luminance(color: string) {
	const { r, g, b } = new Color(color)
	return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// The contrast of WCAG 2, from 1 (none) to 21. Below 1, the "light" colour is the darker one.
const contrast = (light: string, dark: string) =>
	(luminance(light) + 0.05) / (luminance(dark) + 0.05)

// Pink: more red than blue, and more blue than green.
function isPinkish(color: string) {
	const { r, g, b } = new Color(color)
	return r > b && b > g
}

// The Dusk of spec 001, which AC3.1 of spec 002 makes more orange.
const DUSK_OF_001 = { horizon: "#ffb27a", top: "#4a4a86", light: "#ff9a55" }

// The seas of spec 002, which spec 003 makes darker at Night and rougher at Dusk and Night.
const NIGHT_SEA_OF_002 = {
	shallow: "#3f7d92",
	middle: "#23527a",
	deep: "#162f5a",
	waveHeight: 1.8,
}
const DUSK_WAVE_HEIGHT_OF_002 = 1.9
const DAY_SEA_OF_002 = {
	shallow: "#8fdcc6",
	middle: "#4fb9b3",
	deep: "#2b8fa6",
	foam: "#ffffff",
	glint: "#fff8e2",
	glintDirection: [-0.36, 0.38, -0.85],
	glintWidth: 0.018,
	contrast: 0.55,
	waveHeight: 1.25,
	glitter: 0,
	glintFollowsSky: false,
}

const HIGH_SUN: Sky = { kind: "sun", azimuth: 180, height: 50, isLow: false }
const LOW_SUN: Sky = { kind: "sun", azimuth: 60, height: 0, isLow: true }
const MOON: Sky = { kind: "moon", phase: 0.5, litSide: "right" }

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

	it("make the fish jump by Day only, and the hearts rise at Dusk only (spec 004, AC2.1 to AC2.3)", () => {
		expect(
			THEMES.filter((theme) => THEME_SETTINGS[theme].areFishJumping),
		).toEqual(["Day"])
		expect(
			THEMES.filter((theme) => THEME_SETTINGS[theme].areHeartsRising),
		).toEqual(["Dusk"])
	})

	it("make the lava glow and light the volcano at Dusk and Night only (spec 003, AC1.4)", () => {
		expect(
			THEMES.filter((theme) => THEME_SETTINGS[theme].isLavaLighting),
		).toEqual(["Dusk", "Night"])
	})

	it("darken the sky from Day to Dusk to Night", () => {
		const [day = 0, dusk = 0, night = 0] = THEMES.map((theme) =>
			lightness(THEME_SETTINGS[theme].sky.top),
		)

		expect(dusk).toBeLessThan(day)
		expect(night).toBeLessThan(dusk)
	})

	it("reflect light from above in every Theme", () => {
		for (const theme of THEMES) {
			expect(THEME_SETTINGS[theme].sea.glintDirection[1]).toBeGreaterThan(0)
		}
	})

	it("make the Dusk horizon and light more orange than in spec 001 (spec 002, AC3.1)", () => {
		const { sky, sun } = THEME_SETTINGS.Dusk

		for (const [color, before] of [
			[sky.horizon, DUSK_OF_001.horizon],
			[sun.color, DUSK_OF_001.light],
		] as const) {
			expect(hue(color)).toBeGreaterThan(15)
			expect(hue(color)).toBeLessThan(35)
			expect(chroma(color)).toBeGreaterThan(chroma(before))
		}
	})

	it("warm the top of the Dusk sky (spec 002, AC3.1)", () => {
		expect(new Color(THEME_SETTINGS.Dusk.sky.top).r).toBeGreaterThan(
			new Color(DUSK_OF_001.top).r,
		)
	})

	it("make the Dusk and Night seas rougher than the Day sea, which keeps the waves of spec 001 (spec 002, AC3.2)", () => {
		expect(THEME_SETTINGS.Day.sea.waveHeight).toBe(1.25)
		expect(THEME_SETTINGS.Dusk.sea.waveHeight).toBeGreaterThan(1.25)
		expect(THEME_SETTINGS.Night.sea.waveHeight).toBeGreaterThan(1.25)
	})

	it("make the Night sea darker than in spec 002, near the island and far from it (spec 003, AC5.1)", () => {
		const { sea } = THEME_SETTINGS.Night

		for (const depth of ["shallow", "middle", "deep"] as const) {
			expect(lightness(sea[depth])).toBeLessThan(
				lightness(NIGHT_SEA_OF_002[depth]) * 0.85,
			)
		}
	})

	it("make the Dusk and Night seas rougher than in spec 002 (spec 003, AC5.2)", () => {
		expect(THEME_SETTINGS.Dusk.sea.waveHeight).toBeGreaterThan(
			DUSK_WAVE_HEIGHT_OF_002 * 1.1,
		)
		expect(THEME_SETTINGS.Night.sea.waveHeight).toBeGreaterThan(
			NIGHT_SEA_OF_002.waveHeight * 1.1,
		)
	})

	it("keep the Day sea of spec 002 (spec 003, AC5.2)", () => {
		expect(THEME_SETTINGS.Day.sea).toMatchObject(DAY_SEA_OF_002)
	})

	it("make the far sea clearly darker than the sky above it at Dusk and Night (spec 004, AC5.1, AC5.2)", () => {
		const { Dusk, Night } = THEME_SETTINGS

		expect(contrast(Dusk.sky.horizon, Dusk.sea.far)).toBeGreaterThan(2.5)
		expect(contrast(Night.sky.horizon, Night.sea.far)).toBeGreaterThan(1.8)
	})

	it("make the Dusk far sea a blood orange (spec 004, AC5.2)", () => {
		const { sky, sea } = THEME_SETTINGS.Dusk

		// Redder than the orange of the sky, and vivid: a dull orange is brown.
		expect(hue(sea.far)).toBeLessThan(hue(sky.horizon))
		expect(new Color(sea.far).getHSL({ h: 0, s: 0, l: 0 }).s).toBeGreaterThan(
			0.5,
		)
	})

	it("make the Night far sea darker than the sea near the island (spec 004, AC5.1)", () => {
		const { sea } = THEME_SETTINGS.Night

		expect(luminance(sea.far)).toBeLessThan(luminance(sea.middle))
	})

	it("let the far sea of the Day fade into the sky, as in spec 003 (spec 004, D9)", () => {
		for (const sky of [HIGH_SUN, LOW_SUN]) {
			const settings = themeSettings("Day", sky)

			expect(settings.sea.far).toBe(settings.sky.horizon)
		}
	})

	it("make the Dusk and Night seas glitter with the sun or the moon, and not the Day sea (spec 002, AC3.2)", () => {
		expect(THEME_SETTINGS.Day.sea.glitter).toBe(0)
		expect(THEME_SETTINGS.Day.sea.glintFollowsSky).toBe(false)
		for (const theme of ["Dusk", "Night"] as const) {
			expect(THEME_SETTINGS[theme].sea.glitter).toBeGreaterThan(0)
			expect(THEME_SETTINGS[theme].sea.glintFollowsSky).toBe(true)
		}
	})

	it("turn the Day sky and sea pinkish while the sun is low (spec 002, AC1.1)", () => {
		const { sky, sea } = themeSettings("Day", LOW_SUN)

		expect(isPinkish(sky.horizon)).toBe(true)
		expect(isPinkish(sea.shallow)).toBe(true)
		expect(isPinkish(THEME_SETTINGS.Day.sky.horizon)).toBe(false)
	})

	it("keep the rest of the Day the same while the sun is low", () => {
		const low = themeSettings("Day", LOW_SUN)

		expect(low.isCampfireLit).toBe(false)
		expect(low.isSomeoneAsleep).toBe(false)
		expect(low.sea.waveHeight).toBe(THEME_SETTINGS.Day.sea.waveHeight)
		expect(low.sea.glitter).toBe(0)
	})

	it("use the usual settings when the sun is not low, and at Dusk and Night", () => {
		expect(themeSettings("Day", HIGH_SUN)).toBe(THEME_SETTINGS.Day)
		expect(themeSettings("Dusk", LOW_SUN)).toBe(THEME_SETTINGS.Dusk)
		expect(themeSettings("Night", MOON)).toBe(THEME_SETTINGS.Night)
	})
})
