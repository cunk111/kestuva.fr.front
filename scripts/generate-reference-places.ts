import { execFileSync } from "node:child_process"
import { writeFileSync } from "node:fs"
import {
	buildReferencePlaces,
	renderReferencePlacesModule,
} from "./tzdata/parse-tzdata"

export type FetchText = (url: string) => Promise<string>

const OUTPUT = "src/features/landing/theme/reference-places.ts"
const TZDATA_RELEASE = /^\d{4}[a-z]$/

// The tz maintainers' own repository, tagged at each tzdata release.
function tzdataUrl(version: string, file: string): string {
	return `https://raw.githubusercontent.com/eggert/tz/${version}/${file}`
}

export async function generateReferencePlacesModule(
	tzdataVersion: string,
	fetchText: FetchText,
): Promise<string> {
	if (!TZDATA_RELEASE.test(tzdataVersion)) {
		throw new Error(`"${tzdataVersion}" is not a tzdata release such as 2026f.`)
	}
	const [zoneTab, zone1970Tab, backward] = await Promise.all([
		fetchText(tzdataUrl(tzdataVersion, "zone.tab")),
		fetchText(tzdataUrl(tzdataVersion, "zone1970.tab")),
		fetchText(tzdataUrl(tzdataVersion, "backward")),
	])
	return renderReferencePlacesModule(
		tzdataVersion,
		buildReferencePlaces(zoneTab, zone1970Tab, backward),
	)
}

export function httpFetchText(
	fetchUrl: (url: string) => Promise<Response> = fetch,
): FetchText {
	return async (url) => {
		const response = await fetchUrl(url)
		if (!response.ok) {
			throw new Error(`GET ${url} answered ${response.status}.`)
		}
		return response.text()
	}
}

if (import.meta.main) {
	const version = process.argv[2] ?? ""
	writeFileSync(
		OUTPUT,
		await generateReferencePlacesModule(version, httpFetchText()),
	)
	// Long entries are wrapped by Biome, so the committed file passes biome ci.
	execFileSync("bunx", ["biome", "format", "--write", OUTPUT], {
		stdio: "inherit",
	})
}
