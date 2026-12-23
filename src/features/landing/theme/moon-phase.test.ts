import { describe, expect, it } from "vitest"
import { moonPhase } from "./moon-phase"

const SYNODIC_MONTH_IN_HOURS = 29.530589 * 24
// The plan's tolerance: 6 hours of the moon's cycle.
const SIX_HOURS = 6 / SYNODIC_MONTH_IN_HOURS
const TEN_MINUTES = 10 / 60 / SYNODIC_MONTH_IN_HOURS
const MS_PER_DAY = 86_400_000

// How far apart two phases are, the short way round: 0.99 and 0.01 are 0.02 apart.
function phaseGap(a: number, b: number) {
	const gap = Math.abs(a - b) % 1
	return Math.min(gap, 1 - gap)
}

// A lunar eclipse only happens at a full moon, and a solar eclipse at a new moon, so the time of
// greatest eclipse is within an hour or so of the true phase. Reference times of greatest eclipse:
// NASA's Five Millennium Canon of eclipses (eclipse.gsfc.nasa.gov).
describe("moonPhase", () => {
	it("is a full moon, 0.5, at the total lunar eclipse of 2000-01-21 at 04:44 UTC, within 6 hours", () => {
		const { phase } = moonPhase(new Date("2000-01-21T04:44:00Z"))

		expect(phaseGap(phase, 0.5)).toBeLessThanOrEqual(SIX_HOURS)
	})

	it.each([
		["2022-11-08T10:59:00Z"],
		["2025-03-14T06:59:00Z"],
		["2026-03-03T11:33:00Z"],
	])(
		"is a full moon at the total lunar eclipse of %s, within 6 hours",
		(instant) => {
			const { phase } = moonPhase(new Date(instant))

			expect(phaseGap(phase, 0.5)).toBeLessThanOrEqual(SIX_HOURS)
		},
	)

	it.each([
		["2017-08-21T18:25:00Z"],
		["2024-04-08T18:17:00Z"],
		["2026-08-12T17:46:00Z"],
	])(
		"is a new moon at the total solar eclipse of %s, within 6 hours",
		(instant) => {
			const { phase } = moonPhase(new Date(instant))

			expect(phaseGap(phase, 0)).toBeLessThanOrEqual(SIX_HOURS)
		},
	)

	// Meeus, Astronomical Algorithms, 2nd edition, example 49.a: the new moon of 1977 February,
	// at 3h37m42s dynamical time, which ran 48 seconds ahead of UTC then. The worked example checks
	// the corrections themselves, so the tolerance is much tighter.
	it("is a new moon at 1977-02-18 03:36:54 UTC, as in Meeus's worked example, within 10 minutes", () => {
		const { phase } = moonPhase(new Date("1977-02-18T03:36:54Z"))

		expect(phaseGap(phase, 0)).toBeLessThanOrEqual(TEN_MINUTES)
	})

	it("is waxing three days after a new moon, and waning three days after a full moon", () => {
		const afterNewMoon = moonPhase(
			new Date(Date.parse("2026-08-12T17:46:00Z") + 3 * MS_PER_DAY),
		)
		const afterFullMoon = moonPhase(
			new Date(Date.parse("2026-03-03T11:33:00Z") + 3 * MS_PER_DAY),
		)

		expect(afterNewMoon.isWaxing).toBe(true)
		expect(afterNewMoon.phase).toBeGreaterThan(0)
		expect(afterNewMoon.phase).toBeLessThan(0.25)
		expect(afterFullMoon.isWaxing).toBe(false)
		expect(afterFullMoon.phase).toBeGreaterThan(0.5)
		expect(afterFullMoon.phase).toBeLessThan(0.75)
	})

	it("gives a phase from 0 up to, but not including, 1, every day for a year", () => {
		for (let day = 0; day < 365; day += 1) {
			const { phase } = moonPhase(
				new Date(Date.UTC(2027, 0, 1) + day * MS_PER_DAY),
			)

			expect(phase).toBeGreaterThanOrEqual(0)
			expect(phase).toBeLessThan(1)
		}
	})
})
