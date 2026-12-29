import { expect, it, vi } from "vitest"

// The Vitest job has no browser: a stand-in notes what the script asks of it.
const { steps, styles, files, seeds, memories, fakeContext } = vi.hoisted(
	() => {
		const steps: string[] = []
		const styles: string[] = []
		const files = new Map<string, string>()
		const seeds: unknown[] = []
		// What the browser of each picture remembers of an earlier visit.
		const memories: unknown[] = []
		type Options = { viewport?: { width: number }; timezoneId?: string }
		const fakePage = ({ viewport: opening, timezoneId }: Options) => {
			let viewport = opening
			let now = "no date"
			// A page may only be opened once its random numbers are fixed, or its cloud would change at
			// every run.
			let seed: unknown
			const fixDate = (time: unknown) => {
				if (typeof time === "number") {
					now = new Date(time).toISOString()
				}
			}
			return {
				addInitScript: async (script: unknown, argument: unknown) => {
					if (String(script).includes("Math.random")) {
						seed = argument
					} else if (String(script).includes("performance.now")) {
						steps.push("stop time")
					} else {
						fixDate(argument)
					}
				},
				setViewportSize: async (size: { width: number }) => {
					viewport = size
					steps.push(`resize ${size.width}`)
				},
				goto: async (url: string) => {
					steps.push(`open ${url} ${viewport?.width} ${timezoneId} ${now}`)
					seeds.push(seed)
				},
				getByRole: (_role: string, { name }: { name: string | RegExp }) => ({
					click: async () => {
						steps.push(`click ${name}`)
					},
					waitFor: async () => {
						steps.push("scene ready")
					},
				}),
				keyboard: {
					press: async (key: string) => {
						steps.push(`press ${key}`)
					},
				},
				waitForTimeout: async () => {},
				screenshot: async ({ style }: { style: string }) => {
					steps.push(style.includes("display: none") ? "bare shot" : "shot")
					styles.push(style)
					return Buffer.from(`${timezoneId} ${now} ${viewport?.width}`)
				},
				// Stands for the conversion, which only a browser can do, for fixing the date and for playing
				// the scene.
				evaluate: async (_script: unknown, argument: unknown) => {
					fixDate(argument)
					if (
						typeof argument === "object" &&
						argument !== null &&
						"pictures" in argument
					) {
						steps.push(`play ${argument.pictures}`)
					}
					return typeof argument === "object" &&
						argument !== null &&
						"source" in argument
						? String(argument.source).replace("image/png", "image/webp")
						: undefined
				},
				close: async () => {},
			}
		}
		const fakeContext = (options: Options = {}) => ({
			newPage: async () => fakePage(options),
			close: async () => {},
		})
		return { steps, styles, files, seeds, memories, fakeContext }
	},
)

vi.mock("@playwright/test", () => ({
	chromium: {
		launch: async () => ({
			newContext: async (options?: {
				viewport: { width: number }
				timezoneId: string
				storageState?: unknown
			}) => {
				memories.push(options?.storageState)
				return fakeContext(options)
			},
			// What the script used before it needed a time zone for each page.
			newPage: async (options?: { viewport: { width: number } }) =>
				fakeContext(options).newPage(),
			close: async () => {},
		}),
	},
}))
vi.mock("node:fs/promises", () => ({
	mkdir: async () => {},
	writeFile: async (file: string, content: Buffer) => {
		files.set(file, content.toString())
	},
}))

const DAY = "Europe/Paris 2027-03-20T13:00:00.000Z"
const DUSK = "Europe/Paris 2027-06-21T20:08:00.000Z"
const NIGHT = "Europe/Paris 2027-03-12T22:00:00.000Z"

it("writes each Theme for a wide and a tall screen, opened at its moment in Paris, from the still starting view, without controls (AC4.5, plan 002 D15)", async () => {
	vi.spyOn(console, "log").mockImplementation(() => {})

	await import("./capture-fallback-pictures")

	expect(Object.fromEntries(files)).toEqual({
		"public/fallback/day.webp": `${DAY} 2560`,
		"public/fallback/dusk.webp": `${DUSK} 2560`,
		"public/fallback/night.webp": `${NIGHT} 2560`,
		"public/fallback/day-portrait.webp": `${DAY} 1080`,
		"public/fallback/dusk-portrait.webp": `${DUSK} 1080`,
		"public/fallback/night-portrait.webp": `${NIGHT} 1080`,
	})
	expect(steps.slice(0, 4)).toEqual([
		`open http://localhost:3000 2560 ${DAY}`,
		"click Pause animation",
		"scene ready",
		"bare shot",
	])
	expect(steps.filter((step) => step === "bare shot")).toHaveLength(6)
	// The page writes the Quote of a tall screen over the picture (plan 005, D11).
	expect(styles.filter((style) => style.includes("[role=img] p"))).toHaveLength(
		6,
	)
	// The same cloud every time the script runs (spec 003, AC6.2).
	expect(seeds).toHaveLength(6)
	for (const seed of seeds) {
		expect(seed).toEqual(expect.any(Number))
	}
	// At Dusk, the scene plays until the seaplane is moored, from a view that no longer turns, in a
	// small window (plan 004, D11).
	const dusk = steps.indexOf(`open http://localhost:3000 640 ${DUSK}`)
	expect(steps.slice(dusk - 1, dusk + 12)).toEqual([
		"stop time",
		`open http://localhost:3000 640 ${DUSK}`,
		"click Pause animation",
		"scene ready",
		"press ArrowLeft",
		"play 20",
		"press ArrowRight",
		"play 20",
		"click Pause animation",
		"play 750",
		"click Pause animation",
		"resize 2560",
		"bare shot",
	])
	// The Theme toggle would put the Day sun at solar noon and keep the view of the first Theme.
	expect(steps.filter((step) => /^click (Day|Dusk|Night)/.test(step))).toEqual(
		[],
	)
	// The hint of the first visit is not a part of the picture (spec 006, D8).
	expect(memories).toEqual(
		Array.from({ length: 6 }, () => ({
			cookies: [],
			origins: [
				{
					origin: "http://localhost:3000",
					localStorage: [{ name: "hasSeenViewHint", value: "true" }],
				},
			],
		})),
	)
})
