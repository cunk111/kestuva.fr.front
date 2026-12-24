import { describe, expect, it } from "vitest"
import { MOORING } from "./island-layout"
import { floatAt, waterHeightAt } from "./sea-waves"

const FIVE_MINUTES = Array.from({ length: 5 * 60 * 5 }, (_, fifth) => fifth / 5)
const WAVE_HEIGHT = 2.3

describe("what floats on the sea (spec 004, AC1.3)", () => {
	const moored = FIVE_MINUTES.map((time) => floatAt(MOORING, time, WAVE_HEIGHT))

	it("rises and falls with the water around it", () => {
		const heights = moored.map(({ y }) => y)
		expect(Math.max(...heights)).toBeGreaterThan(0.03)
		expect(Math.min(...heights)).toBeLessThan(-0.03)
		for (const [index, time] of FIVE_MINUTES.entries()) {
			const water = waterHeightAt(MOORING, time, WAVE_HEIGHT)
			expect(Math.abs((heights[index] ?? 9) - water)).toBeLessThan(0.2)
		}
	})

	it("rocks gently, from nose to tail and from side to side", () => {
		for (const angles of [
			moored.map(({ pitch }) => pitch),
			moored.map(({ bank }) => bank),
		]) {
			expect(Math.max(...angles)).toBeGreaterThan(0.02)
			expect(Math.min(...angles)).toBeLessThan(-0.02)
			expect(Math.max(...angles.map(Math.abs))).toBeLessThan(0.2)
			for (const [index, angle] of angles.slice(1).entries()) {
				expect(Math.abs(angle - (angles[index] ?? 0))).toBeLessThan(0.04)
			}
		}
	})

	it("lies flat on a sea without waves", () => {
		const { y, pitch, bank } = floatAt(MOORING, 12, 0)
		expect(y).toBeCloseTo(0)
		expect(pitch).toBeCloseTo(0)
		expect(bank).toBeCloseTo(0)
	})
})
