import { devices, expect, type Page, test } from "@playwright/test"
import { holdGraphicScene } from "./hold-graphic-scene"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

const spinner = (page: Page) => page.getByRole("status", { name: "Loading" })
const scene = (page: Page) => page.getByRole("img", { name: /island/i })

async function expectSceneToFillTheViewport(page: Page) {
	const box = await scene(page).boundingBox()
	const viewport = page.viewportSize()
	expect(box).toEqual({ x: 0, y: 0, ...viewport })
}

test.describe("Graphic Scene", () => {
	test("replaces the spinner once it is ready (AC1.1, AC4.2)", async ({
		page,
	}) => {
		await page.goto("/")

		await expect(spinner(page)).toBeHidden({ timeout: SCENE_TIMEOUT_MS })
		await expect(scene(page)).toBeVisible()
		await expectSceneToFillTheViewport(page)
	})

	test("is not announced before it is ready (AC4.1)", async ({ page }) => {
		await holdGraphicScene(page)
		await page.goto("/")

		await expect(spinner(page)).toBeVisible()
		await expect(scene(page)).toHaveCount(0)
	})

	test("describes what it shows to screen readers (AC5.4)", async ({
		page,
	}) => {
		await page.goto("/")

		await expect(scene(page)).toHaveAccessibleName(/hut.*palm trees.*sea/i, {
			timeout: SCENE_TIMEOUT_MS,
		})
	})

	test("names every object of the island (AC1.2, AC5.4)", async ({ page }) => {
		await page.goto("/")
		await expect(scene(page)).toBeVisible({ timeout: SCENE_TIMEOUT_MS })

		for (const object of [
			/hut/i,
			/black flag/i,
			/palm trees/i,
			/hammock/i,
			/treasure chest/i,
			/campfire/i,
			/hermit crabs/i,
		]) {
			await expect(scene(page)).toHaveAccessibleName(object, { timeout: 1_000 })
		}
	})

	test("starts without console errors", async ({ page }) => {
		const errors: string[] = []
		page.on("console", (message) => {
			if (message.type() === "error") {
				errors.push(message.text())
			}
		})
		page.on("pageerror", (error) => errors.push(error.message))

		await page.goto("/")
		await expect(spinner(page)).toBeHidden({ timeout: SCENE_TIMEOUT_MS })

		expect(errors).toEqual([])
	})
})

test.describe("Graphic Scene on a phone", () => {
	const { viewport, userAgent, hasTouch } = devices["Pixel 7"]
	test.use({ viewport, userAgent, hasTouch })

	test("fills the phone's screen (AC4.7)", async ({ page }) => {
		await page.goto("/")

		await expect(spinner(page)).toBeHidden({ timeout: SCENE_TIMEOUT_MS })
		await expectSceneToFillTheViewport(page)
	})
})
