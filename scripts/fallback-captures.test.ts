import { describe, expect, it } from "vitest"
import { moonPhase } from "../src/features/landing/theme/moon-phase"
import {
	CALIBRATION_INSTANT,
	CALIBRATION_TIME_ZONE,
	resolveSky,
	THINNEST_CRESCENT,
} from "../src/features/landing/theme/resolve-sky"
import { resolveTheme } from "../src/features/landing/theme/resolve-theme"
import type { Theme } from "../src/features/landing/theme/theme"
import { FALLBACK_CAPTURES } from "./fallback-captures"

const MINUTE = 60_000

function captureOf(theme: Theme) {
	const capture = FALLBACK_CAPTURES.find((each) => each.theme === theme)
	expect(capture).toBeDefined()
	return {
		timeZone: capture?.timeZone ?? "",
		instant: new Date(capture?.instant ?? Number.NaN),
	}
}

// How much of the moon's disc is lit, from 0 at the new moon to 1 at the full moon.
const litShare = (phase: number) => (1 - Math.cos(2 * Math.PI * phase)) / 2

describe("the captures of the Fallback pictures (plan 002, D15)", () => {
	it("take one picture per Theme, in Paris", () => {
		expect(FALLBACK_CAPTURES.map(({ theme }) => theme).sort()).toEqual([
			"Day",
			"Dusk",
			"Night",
		])
		for (const { timeZone } of FALLBACK_CAPTURES) {
			expect(timeZone).toBe("Europe/Paris")
		}
	})

	it("take the Day at the calibration moment, 2027-03-20 at 13:00 UTC, which shows the hut front (D2)", () => {
		const { timeZone, instant } = captureOf("Day")

		expect(instant.toISOString()).toBe("2027-03-20T13:00:00.000Z")
		expect(instant.getTime()).toBe(CALIBRATION_INSTANT.getTime())
		expect(timeZone).toBe(CALIBRATION_TIME_ZONE)
	})

	it("open each picture on its Theme, without the Theme toggle", () => {
		for (const { theme, timeZone, instant } of FALLBACK_CAPTURES) {
			expect(resolveTheme(new Date(instant), timeZone)).toBe(theme)
		}
	})

	it("take the Dusk a few minutes after the sunset (AC1.3)", () => {
		const { timeZone, instant } = captureOf("Dusk")

		expect(resolveTheme(instant, timeZone)).toBe("Dusk")
		expect(
			resolveTheme(new Date(instant.getTime() - 30 * MINUTE), timeZone),
		).toBe("Day")
	})

	it("take the Dusk on the longest day, about ten minutes after the sunset (plan 004, D11)", () => {
		const { timeZone, instant } = captureOf("Dusk")

		expect(instant.toISOString()).toMatch(/-06-21T/)
		const minutesBefore = (minutes: number) =>
			resolveTheme(new Date(instant.getTime() - minutes * MINUTE), timeZone)
		expect(minutesBefore(8)).toBe("Dusk")
		expect(minutesBefore(12)).toBe("Day")
	})

	it("take the Night on a waxing crescent, according to moon-phase.ts (AC5.1)", () => {
		const { timeZone, instant } = captureOf("Night")
		const { phase, isWaxing } = moonPhase(instant)

		expect(isWaxing).toBe(true)
		expect(litShare(phase)).toBeGreaterThan(THINNEST_CRESCENT)
		expect(litShare(phase)).toBeLessThan(0.4)
		const sky = resolveSky(instant, timeZone, "Night", false)
		expect(sky).toMatchObject({ kind: "moon", litSide: "right" })
		expect(sky.kind === "moon" && litShare(sky.phase) < 0.4).toBe(true)
	})
})
