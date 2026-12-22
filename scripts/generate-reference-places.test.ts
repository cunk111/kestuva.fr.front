import { describe, expect, it } from "vitest"
import { generateReferencePlacesModule } from "./generate-reference-places"

describe("generateReferencePlacesModule", () => {
	it("fetches zone1970.tab and backward for the given tzdata version", async () => {
		const requested: string[] = []
		const source = await generateReferencePlacesModule("2026f", async (url) => {
			requested.push(url)
			return url.endsWith("zone1970.tab")
				? "FR,MC\t+4852+00220\tEurope/Paris\n"
				: "Link\tEurope/Paris\t\tEurope/Monaco-Old\n"
		})

		expect(requested.sort()).toEqual([
			"https://raw.githubusercontent.com/eggert/tz/2026f/backward",
			"https://raw.githubusercontent.com/eggert/tz/2026f/zone1970.tab",
		])
		expect(source).toContain('export const TZDATA_VERSION = "2026f"')
		expect(source).toContain('"Europe/Monaco-Old"')
	})

	it("refuses a version that is not a tzdata release name", async () => {
		await expect(
			generateReferencePlacesModule("main", async () => ""),
		).rejects.toThrow('"main" is not a tzdata release such as 2026f.')
	})
})
