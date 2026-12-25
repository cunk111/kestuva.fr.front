import { expect, type Page, test } from "@playwright/test"
import { fixDate } from "./fix-date"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

// Software WebGL draws a small picture more than twice as fast as a full screen. On a slow CI
// runner, these tests came close to their time limit or went past it.
const SMALL_SCREEN = { width: 640, height: 400 }

const THEMES = ["Day", "Dusk", "Night"] as const

const scene = (page: Page) => page.getByRole("img", { name: /island/i })
const pauseToggle = (page: Page) =>
	page.getByRole("button", { name: "Pause animation" })
const themeToggle = (page: Page) =>
	page.getByRole("radiogroup", { name: "Theme" })

async function open(page: Page) {
	await page.goto("/")
	await expect(scene(page)).toBeVisible({ timeout: SCENE_TIMEOUT_MS })
}

// Two pictures of the whole scene, taken a second apart.
async function isMoving(page: Page) {
	const before = await page.screenshot()
	await page.waitForTimeout(1_000)
	const after = await page.screenshot()
	return !before.equals(after)
}

// The scene draws nothing more once paused, but a slow CI runner still shows for a moment the
// pictures drawn before the click. An animation that did not stop would never pass: no two
// pictures of it, a second apart, are the same.
async function expectToStop(page: Page) {
	await expect.poll(() => isMoving(page), { timeout: 10_000 }).toBe(false)
}

test.describe("Animation and Pause toggle", () => {
	test.use({ viewport: SMALL_SCREEN })

	for (const theme of THEMES) {
		test(`moves, stops and moves again in ${theme} (AC1.3, AC5.6, AC5.7)`, async ({
			page,
		}) => {
			await open(page)
			await themeToggle(page).getByRole("radio", { name: theme }).click()
			expect(await isMoving(page)).toBe(true)

			await pauseToggle(page).click()
			await expect(pauseToggle(page)).toHaveAttribute("aria-pressed", "true")
			await expectToStop(page)

			await pauseToggle(page).click()
			await expect(pauseToggle(page)).toHaveAttribute("aria-pressed", "false")
			// The colours of the button fade for a moment after the click.
			await page.waitForTimeout(500)
			expect(await isMoving(page)).toBe(true)
		})
	}

	test("freezes the glitter of the Night sea when paused (spec 002, AC3.2)", async ({
		page,
	}) => {
		await fixDate(page, "2026-06-21T23:30:00+02:00")
		await open(page)
		await pauseToggle(page).click()
		await expectToStop(page)

		const before = await page.screenshot()
		await page.waitForTimeout(1_000)
		expect(before.equals(await page.screenshot())).toBe(true)
	})

	test("still changes the Theme while paused", async ({ page }) => {
		await open(page)
		await themeToggle(page).getByRole("radio", { name: "Day" }).click()
		await pauseToggle(page).click()
		await expectToStop(page)
		const day = await page.screenshot()

		await themeToggle(page).getByRole("radio", { name: "Night" }).click()
		await expectToStop(page)

		expect(day.equals(await page.screenshot())).toBe(false)
	})

	test("is next to the Theme toggle, near the bottom right corner (AC5.9)", async ({
		page,
	}) => {
		await open(page)

		const pause = await pauseToggle(page).boundingBox()
		const theme = await themeToggle(page).boundingBox()
		const viewport = page.viewportSize()
		if (pause === null || theme === null || viewport === null) {
			throw new Error("A control has no place on the page.")
		}
		expect(pause.x).toBeGreaterThan(viewport.width / 2)
		expect(pause.y).toBeGreaterThan(viewport.height * 0.75)
		expect(pause.x - (theme.x + theme.width)).toBeGreaterThanOrEqual(0)
		expect(pause.x - (theme.x + theme.width)).toBeLessThan(40)
	})

	test("works with the keyboard only, just after the Theme toggle (AC5.8)", async ({
		page,
	}) => {
		await open(page)

		// The menu, the Theme toggle, then the Pause toggle.
		for (let stop = 0; stop < 3; stop += 1) {
			await page.keyboard.press("Tab")
		}
		await expect(pauseToggle(page)).toBeFocused()
		await page.keyboard.press("Space")

		await expect(pauseToggle(page)).toHaveAttribute("aria-pressed", "true")
	})

	test("is animated again after a reload (AC5.10)", async ({ page }) => {
		await open(page)
		await pauseToggle(page).click()
		await expect(pauseToggle(page)).toHaveAttribute("aria-pressed", "true")

		await page.reload()
		await expect(scene(page)).toBeVisible({ timeout: SCENE_TIMEOUT_MS })

		await expect(pauseToggle(page)).toHaveAttribute("aria-pressed", "false")
		expect(await isMoving(page)).toBe(true)
	})
})
