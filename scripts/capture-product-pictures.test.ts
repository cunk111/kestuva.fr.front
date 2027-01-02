import { expect, it, vi } from "vitest"
import { OBJECT_IDS } from "../src/features/shop/objects/object-ids"

// The Vitest job has no browser: a stand-in notes what the script asks of it.
const { files, fakePage } = vi.hoisted(() => {
	const files = new Map<string, string>()
	const fakePage = () => {
		let html = ""
		const did: string[] = []
		return {
			setContent: async (content: string) => {
				html = content
			},
			addScriptTag: async ({ content }: { content: string }) => {
				did.push(content)
			},
			locator: (selector: string) => ({
				waitFor: async () => {
					did.push(`waits for ${selector}`)
				},
			}),
			screenshot: async ({ omitBackground }: { omitBackground: boolean }) =>
				Buffer.from(
					[
						/data-picture="([^"]+)"/.exec(html)?.[1],
						...did,
						omitBackground ? "transparent" : "opaque",
					].join(", "),
				),
			// The browser turns the PNG into WebP.
			evaluate: async (_run: unknown, { source }: { source: string }) =>
				source.replace("image/png", "image/webp"),
			close: async () => {},
		}
	}
	return { files, fakePage }
})

vi.mock("@playwright/test", () => ({
	chromium: {
		launch: async () => ({
			newPage: async () => fakePage(),
			close: async () => {},
		}),
	},
}))
vi.mock("node:child_process", () => ({
	execFileSync: () => "the code of the object",
}))
vi.mock("node:fs/promises", () => ({
	mkdir: async () => {},
	writeFile: async (file: string, content: Buffer) => {
		files.set(file, content.toString())
	},
}))

it("writes a transparent picture of each object and of the two closed chests, once it is drawn (plan 010, D19, plan 011, D9)", async () => {
	vi.spyOn(console, "log").mockImplementation(() => {})

	await import("./capture-product-pictures")

	expect(Object.fromEntries(files)).toEqual(
		Object.fromEntries(
			[...OBJECT_IDS, "sea-chest-closed", "empty-treasure-chest-closed"].map(
				(name) => [
					`public/objects/${name}.webp`,
					`${name}, the code of the object, waits for [data-drawn], transparent`,
				],
			),
		),
	)
})
