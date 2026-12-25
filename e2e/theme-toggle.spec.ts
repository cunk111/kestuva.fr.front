import { expect, type Page, test } from "@playwright/test"
import { fixDate } from "./fix-date"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

const scene = (page: Page) => page.getByRole("img", { name: /island/i })
const themeToggle = (page: Page) =>
	page.getByRole("radiogroup", { name: "Theme" })

const OPENING_TIMES = {
	Day: "2026-06-21T12:00:00+02:00",
	Night: "2026-06-21T23:30:00+02:00",
} as const

const DESCRIPTIONS = {
	Day: /by day/i,
	Dusk: /at dusk/i,
	Night: /at night/i,
} as const

async function openAt(page: Page, now: string) {
	await fixDate(page, now)
	await page.goto("/")
	await expect(scene(page)).toBeVisible({ timeout: SCENE_TIMEOUT_MS })
}

async function expectTheme(page: Page, theme: keyof typeof DESCRIPTIONS) {
	await expect(scene(page)).toHaveAccessibleName(DESCRIPTIONS[theme])
	await expect(
		themeToggle(page).getByRole("radio", { name: theme }),
	).toBeChecked()
}

test.describe("Theme toggle, in Paris", () => {
	test.use({ timezoneId: "Europe/Paris" })

	test("is visible near the bottom right corner (AC3.1)", async ({ page }) => {
		await openAt(page, OPENING_TIMES.Day)

		const box = await themeToggle(page).boundingBox()
		const viewport = page.viewportSize()
		expect(box).not.toBeNull()
		expect(viewport).not.toBeNull()
		if (box === null || viewport === null) {
			return
		}
		expect(box.x).toBeGreaterThan(viewport.width / 2)
		expect(box.y).toBeGreaterThan(viewport.height * 0.75)
	})

	// Two rounds cover the six ways from one Theme to another, each in a single click (AC3.2).
	for (const round of [
		["Dusk", "Night", "Day"],
		["Night", "Dusk", "Day"],
	] as const) {
		test(`goes from Day to ${round.join(", then ")}, one click each (AC3.2)`, async ({
			page,
		}) => {
			await openAt(page, OPENING_TIMES.Day)
			await expectTheme(page, "Day")

			for (const theme of round) {
				await themeToggle(page).getByRole("radio", { name: theme }).click()
				await expectTheme(page, theme)
			}
		})
	}

	test("works with the keyboard only, just after the menu (AC5.2)", async ({
		page,
	}) => {
		await openAt(page, OPENING_TIMES.Day)

		await page.keyboard.press("Tab")
		await page.keyboard.press("Tab")
		const day = themeToggle(page).getByRole("radio", { name: "Day" })
		await expect(day).toBeFocused()
		expect(await day.evaluate((radio) => radio.matches(":focus-visible"))).toBe(
			true,
		)

		await page.keyboard.press("ArrowRight")
		await expectTheme(page, "Dusk")
		await page.keyboard.press("ArrowRight")
		await expectTheme(page, "Night")
	})

	test("follows the time of day again after a reload (AC3.4)", async ({
		page,
	}) => {
		await openAt(page, OPENING_TIMES.Night)
		await themeToggle(page).getByRole("radio", { name: "Day" }).click()
		await expectTheme(page, "Day")

		await page.reload()
		await expect(scene(page)).toBeVisible({ timeout: SCENE_TIMEOUT_MS })

		await expectTheme(page, "Night")
	})
})
