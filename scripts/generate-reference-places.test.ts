import { describe, expect, it } from "vitest"
import {
	generateReferencePlacesModule,
	httpFetchText,
} from "./generate-reference-places"

describe("generateReferencePlacesModule", () => {
	it("fetches zone.tab, zone1970.tab and backward for the given tzdata version", async () => {
		const requested: string[] = []
		const source = await generateReferencePlacesModule("2026f", async (url) => {
			requested.push(url)
			if (url.endsWith("/zone.tab")) {
				return "MC\t+4342+00723\tEurope/Monaco\n"
			}
			return url.endsWith("/zone1970.tab")
				? "FR,MC\t+4852+00220\tEurope/Paris\n"
				: "Link\tEurope/Paris\t\tEurope/Monaco-Old\n"
		})

		expect(requested.sort()).toEqual([
			"https://raw.githubusercontent.com/eggert/tz/2026f/backward",
			"https://raw.githubusercontent.com/eggert/tz/2026f/zone.tab",
			"https://raw.githubusercontent.com/eggert/tz/2026f/zone1970.tab",
		])
		expect(source).toContain('export const TZDATA_VERSION = "2026f"')
		expect(source).toContain('"Europe/Monaco-Old"')
		expect(source).toContain(
			'"Europe/Monaco": { latitude: 43.7, longitude: 7.3833 },',
		)
	})

	it("refuses a version that is not a tzdata release name", async () => {
		await expect(
			generateReferencePlacesModule("main", async () => ""),
		).rejects.toThrow('"main" is not a tzdata release such as 2026f.')
	})
})

describe("httpFetchText", () => {
	it("returns the body of a successful response", async () => {
		const fetchText = httpFetchText(async () => new Response("FR,MC"))

		await expect(fetchText("https://example.test/zone1970.tab")).resolves.toBe(
			"FR,MC",
		)
	})

	it("fails on an unsuccessful response, naming the URL and status", async () => {
		const fetchText = httpFetchText(
			async () => new Response("Not Found", { status: 404 }),
		)

		await expect(fetchText("https://example.test/missing")).rejects.toThrow(
			"GET https://example.test/missing answered 404.",
		)
	})
})
