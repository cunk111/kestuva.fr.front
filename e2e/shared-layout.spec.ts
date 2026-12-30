import { expect, test } from "@playwright/test"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

test("the sign-in has its own address, over the same island (AC4.3)", async ({
	page,
}) => {
	const response = await page.goto("/sign-in")

	expect(response?.status()).toBe(200)
	// The scene takes the place of the Fallback picture in the Porthole (AC5.1).
	const picture = page.locator("img")
	await expect(picture).toBeVisible()
	await expect(picture).toHaveCount(0, { timeout: SCENE_TIMEOUT_MS })
	await expect(page.getByRole("img", { name: /island/i })).toBeVisible()
})

test("the Graphic Scene does not start again when the address changes (AC4.3)", async ({
	page,
}) => {
	await page.goto("/")
	const canvas = page.locator("canvas")
	await expect(page.getByRole("img", { name: /island/i })).toBeVisible({
		timeout: SCENE_TIMEOUT_MS,
	})
	// A mark that a new canvas would not have.
	await canvas.evaluate((element) => element.setAttribute("data-first", ""))

	await page.evaluate(() => window.history.pushState(null, "", "/sign-in"))
	await expect(page).toHaveURL("/sign-in")
	await expect(canvas).toHaveAttribute("data-first")

	await page.goBack()
	await expect(page).toHaveURL("/")
	await expect(canvas).toHaveAttribute("data-first")
	await expect(page.getByRole("status")).toHaveCount(0)
})
