import { expect, type Page, test } from "@playwright/test"
import { fixDate } from "./fix-date"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

const scene = (page: Page) => page.getByRole("img", { name: /island/i })

async function openAt(page: Page, now: string) {
	await fixDate(page, now)
	await page.goto("/")
	await expect(scene(page)).toBeVisible({ timeout: SCENE_TIMEOUT_MS })
}

test.describe("Theme on opening, in Paris", () => {
	test.use({ timezoneId: "Europe/Paris" })

	test('is Night at 23:30, with "zzzz" and no fire (AC2.2, AC2.7)', async ({
		page,
	}) => {
		await openAt(page, "2026-06-21T23:30:00+02:00")

		await expect(scene(page)).toHaveAccessibleName(/at night/i)
		await expect(scene(page)).toHaveAccessibleName(/zzzz/i)
		await expect(scene(page)).toHaveAccessibleName(/unlit campfire/i)
	})

	test("is Dusk just after sunset, with a burning campfire (AC2.9, AC2.11)", async ({
		page,
	}) => {
		await openAt(page, "2026-06-21T22:10:00+02:00")

		await expect(scene(page)).toHaveAccessibleName(/at dusk/i)
		await expect(scene(page)).toHaveAccessibleName(/burning campfire/i)
		await expect(scene(page)).not.toHaveAccessibleName(/zzzz/i)
	})

	test("is Day at noon (AC2.1, AC2.6)", async ({ page }) => {
		await openAt(page, "2026-06-21T12:00:00+02:00")

		await expect(scene(page)).toHaveAccessibleName(/by day/i)
		await expect(scene(page)).toHaveAccessibleName(/unlit campfire/i)
		await expect(scene(page)).not.toHaveAccessibleName(/zzzz/i)
	})

	test("shows the moon at 23:30, with its phase (spec 002, AC2.1, AC2.3)", async ({
		page,
	}) => {
		await openAt(page, "2026-06-21T23:30:00+02:00")

		await expect(scene(page)).toHaveAccessibleName(/moon/i)
	})

	test("shows a sliver of the sun on the sea just after sunset, and no moon (spec 002, AC1.3, AC2.2)", async ({
		page,
	}) => {
		await openAt(page, "2026-06-21T22:10:00+02:00")

		await expect(scene(page)).toHaveAccessibleName(/sliver of the sun/i)
		await expect(scene(page)).not.toHaveAccessibleName(/moon/i)
	})

	test("shows no moon at noon (spec 002, AC2.2)", async ({ page }) => {
		await openAt(page, "2026-06-21T12:00:00+02:00")

		await expect(scene(page)).not.toHaveAccessibleName(/moon/i)
	})

	test("does not change when the clock passes sunrise (AC2.5)", async ({
		page,
	}) => {
		await openAt(page, "2026-06-21T23:30:00+02:00")

		await fixDate(page, "2026-06-22T12:00:00+02:00")
		// Any change would come from a timer or from the page regaining the focus.
		await page.evaluate(() => {
			window.dispatchEvent(new Event("focus"))
			document.dispatchEvent(new Event("visibilitychange"))
		})
		await page.waitForTimeout(1_500)

		await expect(scene(page)).toHaveAccessibleName(/at night/i)
	})

	test("never asks for the location (AC2.8)", async ({ page }) => {
		await page.addInitScript(() => {
			const calls: string[] = []
			Object.assign(window, { geolocationCalls: calls })
			for (const method of ["getCurrentPosition", "watchPosition"] as const) {
				Object.defineProperty(Geolocation.prototype, method, {
					value: () => calls.push(method),
				})
			}
		})
		await openAt(page, "2026-06-21T23:30:00+02:00")

		await expect(scene(page)).toHaveAccessibleName(/at night/i)
		expect(
			await page.evaluate(() => Reflect.get(window, "geolocationCalls")),
		).toEqual([])
	})
})

test.describe("Theme on opening, where dusk lasts until sunrise", () => {
	test.use({ timezoneId: "Atlantic/Reykjavik" })

	test("is Dusk at 01:30 in June (AC2.10)", async ({ page }) => {
		await openAt(page, "2026-06-21T01:30:00Z")

		await expect(scene(page)).toHaveAccessibleName(/at dusk/i)
	})
})

test.describe("Theme on opening, without sunrise or sunset", () => {
	test.use({ timezoneId: "Arctic/Longyearbyen" })

	test("is Day during the polar night (AC2.4)", async ({ page }) => {
		await openAt(page, "2026-12-21T23:30:00+01:00")

		await expect(scene(page)).toHaveAccessibleName(/by day/i)
	})
})

test.describe("Theme on opening, in a time zone without a reference place", () => {
	test.use({ timezoneId: "UTC" })

	test("is Day even at midnight (AC2.3)", async ({ page }) => {
		await openAt(page, "2026-06-21T00:00:00Z")

		await expect(scene(page)).toHaveAccessibleName(/by day/i)
	})
})
