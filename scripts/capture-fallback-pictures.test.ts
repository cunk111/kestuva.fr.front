import { expect, it, vi } from "vitest"

// The Vitest job has no browser: a stand-in notes what the script asks of it.
const { steps, files, fakePage } = vi.hoisted(() => {
	const steps: string[] = []
	const files = new Map<string, string>()
	const fakePage = ({ viewport }: { viewport?: { width: number } } = {}) => {
		let theme = "none"
		return {
			goto: async (url: string) => {
				steps.push(`open ${url} ${viewport?.width}`)
			},
			getByRole: (role: string, { name }: { name: string | RegExp }) => ({
				click: async () => {
					steps.push(`click ${name}`)
					theme = role === "radio" ? String(name) : theme
				},
				waitFor: async () => {
					steps.push("scene ready")
				},
			}),
			waitForTimeout: async () => {},
			screenshot: async ({ style }: { style: string }) => {
				steps.push(style.includes("display: none") ? "bare shot" : "shot")
				return Buffer.from(`${theme} ${viewport?.width}`)
			},
			// Stands for the conversion, which only a browser can do.
			evaluate: async (_convert: unknown, { source }: { source: string }) =>
				source.replace("image/png", "image/webp"),
			close: async () => {},
		}
	}
	return { steps, files, fakePage }
})

vi.mock("@playwright/test", () => ({
	chromium: {
		launch: async () => ({
			newPage: async (options?: { viewport: { width: number } }) =>
				fakePage(options),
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

it("writes each Theme for a wide and a tall screen, from the still starting view, without controls (AC4.5)", async () => {
	vi.spyOn(console, "log").mockImplementation(() => {})

	await import("./capture-fallback-pictures")

	expect(Object.fromEntries(files)).toEqual({
		"public/fallback/day.webp": "Day 2560",
		"public/fallback/dusk.webp": "Dusk 2560",
		"public/fallback/night.webp": "Night 2560",
		"public/fallback/day-portrait.webp": "Day 1080",
		"public/fallback/dusk-portrait.webp": "Dusk 1080",
		"public/fallback/night-portrait.webp": "Night 1080",
	})
	expect(steps.slice(1, 5)).toEqual([
		"click Pause animation",
		"scene ready",
		"click Day",
		"bare shot",
	])
	expect(steps.filter((step) => step === "bare shot")).toHaveLength(6)
})
