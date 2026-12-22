import { describe, expect, it } from "vitest"
import {
	buildReferencePlaces,
	parseCoordinates,
	renderReferencePlacesModule,
} from "./parse-tzdata"

describe("parseCoordinates", () => {
	it("reads degrees and minutes (±DDMM±DDDMM)", () => {
		const paris = parseCoordinates("+4852+00220")

		expect(paris?.latitude).toBeCloseTo(48 + 52 / 60, 4)
		expect(paris?.longitude).toBeCloseTo(2 + 20 / 60, 4)
	})

	it("reads degrees, minutes and seconds (±DDMMSS±DDDMMSS)", () => {
		const london = parseCoordinates("+513030-0000731")

		expect(london?.latitude).toBeCloseTo(51 + 30 / 60 + 30 / 3600, 4)
		expect(london?.longitude).toBeCloseTo(-(7 / 60 + 31 / 3600), 4)
	})

	it("reads southern and western coordinates as negative", () => {
		const buenosAires = parseCoordinates("-3436-05827")

		expect(buenosAires?.latitude).toBeCloseTo(-(34 + 36 / 60), 4)
		expect(buenosAires?.longitude).toBeCloseTo(-(58 + 27 / 60), 4)
	})

	it.each([
		"",
		"4852+00220",
		"+48+002",
		"+4852+0022",
		"+4852+0022030",
		"north",
	])("rejects %j", (text) => {
		expect(parseCoordinates(text)).toBeUndefined()
	})
})

const ZONE1970_TAB = `# tzdb timezone descriptions
#codes\tcoordinates\tTZ\tcomments
XX\tnowhere\tEtc/Broken
YY\nFR,MC\t+4852+00220\tEurope/Paris
GB,GG,IM,JE\t+513030-0000731\tEurope/London
AE,OM,RE,SC,TF\t+2518+05518\tAsia/Dubai\tCrozet
`

const BACKWARD = `# Links for backward compatibility
Link\tEurope/London\t\tEurope/Jersey
Link\tEurope/Jersey\t\tGB-Jersey-Old
Link\tEtc/UTC\t\t\tUTC
Rule\tUSback\t1918\t1919\t-\tMar\tlastSun\t2:00\t1:00\tD

Link\tEurope/Loop\t\tEurope/Loop
`

describe("buildReferencePlaces", () => {
	const places = buildReferencePlaces(ZONE1970_TAB, BACKWARD)

	it("gives every zone of zone1970.tab its coordinates", () => {
		expect(places["Europe/Paris"]).toEqual(parseCoordinates("+4852+00220"))
		expect(places["Asia/Dubai"]).toEqual(parseCoordinates("+2518+05518"))
	})

	it("gives a link the coordinates of its target, through chains of links", () => {
		expect(places["Europe/Jersey"]).toEqual(places["Europe/London"])
		expect(places["GB-Jersey-Old"]).toEqual(places["Europe/London"])
	})

	it("leaves out links to zones without coordinates, and loops", () => {
		expect(places).not.toHaveProperty("UTC")
		expect(places).not.toHaveProperty("Europe/Loop")
		expect(places).not.toHaveProperty("Etc/Broken")
	})

	it("lists time zones in alphabetical order, for stable diffs", () => {
		expect(Object.keys(places)).toEqual([
			"Asia/Dubai",
			"Europe/Jersey",
			"Europe/London",
			"Europe/Paris",
			"GB-Jersey-Old",
		])
	})
})

describe("renderReferencePlacesModule", () => {
	it("writes a TypeScript module with the version and every place, rounded to 4 decimals", () => {
		const source = renderReferencePlacesModule("2026f", {
			"Europe/Paris": { latitude: 48.866_666_6, longitude: 2.333_333_3 },
		})

		expect(source).toContain("GENERATED")
		expect(source).toContain("scripts/generate-reference-places.ts")
		expect(source).toContain('export const TZDATA_VERSION = "2026f"')
		expect(source).toContain(
			'"Europe/Paris": { latitude: 48.8667, longitude: 2.3333 },',
		)
	})
})
