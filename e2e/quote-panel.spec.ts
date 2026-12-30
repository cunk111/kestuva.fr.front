import { expect, test } from "@playwright/test"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

// Words that only the panel holds, whatever the build does to the names in the code.
const WORDS_OF_PANEL = [
	"Fly around the quote",
	"Red ray to the sea",
	"Face the camera",
	"Newsreader ExtraLight",
]

test("leaves the panel of settings out of the built site, and its code too (plan 005, D5)", async ({
	page,
}) => {
	const scripts: Promise<string>[] = []
	page.on("response", (response) => {
		if (response.request().resourceType() === "script") {
			scripts.push(response.text())
		}
	})
	await page.goto("/")
	await expect(page.getByRole("img", { name: /island/i })).toBeVisible({
		timeout: SCENE_TIMEOUT_MS,
	})

	await expect(page.getByRole("slider")).toHaveCount(0)
	await expect(page.getByText("Fly around the quote")).toHaveCount(0)
	const code = (await Promise.all(scripts)).join("\n")
	// The code of the Quote has been read, where the panel would be: it holds the name of the author.
	expect(code).toContain("John Donne")
	for (const words of WORDS_OF_PANEL) {
		expect(code).not.toContain(words)
	}
})
