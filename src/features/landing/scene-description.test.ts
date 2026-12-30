import { createTranslator } from "next-intl"
import { describe, expect, it } from "vitest"
import type { Sky } from "@/features/theme/resolve-sky"
import type { Theme } from "@/features/theme/theme"
import { LANGUAGE, MESSAGES } from "@/i18n/language"
import { describeScene as describeWith } from "./scene-description"

const t = createTranslator({
	locale: LANGUAGE,
	messages: MESSAGES,
	namespace: "Scene",
})
const describeScene = (theme: Theme, sky?: Sky) => describeWith(t, theme, sky)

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
		expect(describeScene("Night")).not.toMatch(/moon/)
		expect(describeScene("Dusk")).not.toMatch(/\bsun\b/)
	})

	it("still describes the island and its Theme with a sky", () => {
		expect(describeScene("Night", moon(0.5))).toMatch(/at night/)
		expect(describeScene("Night", moon(0.5))).toMatch(/zzzz/)
		expect(describeScene("Dusk", DUSK_SUN)).toMatch(/burning campfire/)
	})

	it.each([
		["Day", DAY_SUN, /seaplane circling the island/],
		["Dusk", DUSK_SUN, /seaplane coming in to land and moor at the dock/],
		["Night", moon(0.5), /seaplane moored at the dock/],
	] as const)(
		"tells what the seaplane is doing in the %s Theme (spec 004, AC6.3)",
		(theme, sky, seaplane) => {
			expect(describeScene(theme, sky)).toMatch(seaplane)
		},
	)

	it("mentions the parrot by Day only (spec 004, AC6.3)", () => {
		expect(describeScene("Day", DAY_SUN)).toMatch(/\bparrot\b/)
		expect(describeScene("Dusk", DUSK_SUN)).not.toMatch(/parrot/)
		expect(describeScene("Night", moon(0.5))).not.toMatch(/parrot/)
	})

	it("describes the seaplane as the Fallback picture shows it, with no landing and no parrot (spec 004, AC6.4)", () => {
		expect(describeScene("Day")).toMatch(/seaplane flying over the sea/)
		expect(describeScene("Dusk")).toMatch(/seaplane moored at the dock/)
		expect(describeScene("Night")).toMatch(/seaplane moored at the dock/)
		for (const theme of ["Day", "Dusk", "Night"] as const) {
			expect(describeScene(theme)).not.toMatch(/parrot|\bland\b|landing/)
		}
	})

	it.each([
		["Day", DAY_SUN],
		["Dusk", DUSK_SUN],
		["Night", moon(0.5)],
	] as const)(
		"ends with the Quote and its author in the %s Theme (spec 005, AC4.1)",
		(theme, sky) => {
			expect(describeScene(theme, sky)).toMatch(
				/ Beside it float the words "No man is an island", by John Donne\.$/,
			)
		},
	)

	it.each(["Day", "Dusk", "Night"] as const)(
		"ends with the Quote and its author for the Fallback picture of the %s Theme (spec 005, AC4.3)",
		(theme) => {
			expect(describeScene(theme)).toMatch(
				/ Beside it float the words "No man is an island", by John Donne\.$/,
			)
		},
	)
})
