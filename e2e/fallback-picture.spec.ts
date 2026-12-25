import { expect, type Page, test } from "@playwright/test"
import { fixDate } from "./fix-date"

const NIGHT = "2026-06-21T23:30:00+02:00"

const picture = (page: Page) => page.getByRole("img", { name: /island/i })

async function expectFallbackPicture(page: Page, theme: RegExp, file: RegExp) {
	await expect(picture(page)).toHaveAccessibleName(theme)
	await expect
		.poll(() =>
			picture(page).evaluate((element) =>
				element instanceof HTMLImageElement && element.naturalWidth > 0
					? new URL(element.currentSrc).pathname
					: "not a loaded picture",
			),
		)
		.toMatch(file)
	await expect(page.locator("canvas")).toHaveCount(0)
	await expect(page.getByRole("status")).toHaveCount(0)
	// Nothing to pause: only the menu remains.
	await expect(page.getByRole("button")).toHaveCount(1)
	await expect(page.getByRole("button", { name: "Menu" })).toBeVisible()
}

test.describe("Fallback picture", () => {
	test.use({ timezoneId: "Europe/Paris" })

	test("replaces the scene, whose code is never downloaded, under reduced motion (AC4.4, AC4.5, AC5.11, AC6.10)", async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: "reduce" })
		await fixDate(page, NIGHT)
		const html = await (await page.request.get("/")).text()
		// Scripts listed in the page's HTML belong to the page; any other one is the lazily loaded scene.
		const sceneScripts: string[] = []
		page.on("request", (request) => {
			const { pathname } = new URL(request.url())
			if (request.resourceType() === "script" && !html.includes(pathname)) {
				sceneScripts.push(pathname)
			}
		})

		await page.goto("/")

		await expectFallbackPicture(page, /at night/i, /\/night\.webp$/)
		await page.waitForLoadState("networkidle")
		expect(sceneScripts).toEqual([])
	})

	test("follows the Theme toggle (AC4.6)", async ({ page }) => {
		await page.emulateMedia({ reducedMotion: "reduce" })
		await fixDate(page, NIGHT)
		await page.goto("/")

		await page.getByRole("radio", { name: "Dusk" }).click()
		await expectFallbackPicture(page, /at dusk/i, /\/dusk\.webp$/)

		await page.getByRole("radio", { name: "Day" }).click()
		await expectFallbackPicture(page, /by day/i, /\/day\.webp$/)
	})

	test("replaces the scene without WebGL (AC4.3)", async ({ page }) => {
		await page.addInitScript(() => {
			HTMLCanvasElement.prototype.getContext = () => null
		})
		await fixDate(page, NIGHT)
		await page.goto("/")

		await expectFallbackPicture(page, /at night/i, /\/night\.webp$/)
	})

	test("replaces a scene that fails to start (AC4.3)", async ({ page }) => {
		const html = await (await page.request.get("/")).text()
		await page.route("**/_next/static/**/*.js*", async (route) => {
			const { pathname } = new URL(route.request().url())
			await (html.includes(pathname) ? route.continue() : route.abort())
		})
		await fixDate(page, NIGHT)
		await page.goto("/")

		await expectFallbackPicture(page, /at night/i, /\/night\.webp$/)
	})
})

test.describe("Fallback picture on a phone", () => {
	test.use({
		timezoneId: "Europe/Paris",
		viewport: { width: 390, height: 844 },
	})

	test("has a picture made for a tall screen", async ({ page }) => {
		await page.emulateMedia({ reducedMotion: "reduce" })
		await fixDate(page, NIGHT)
		await page.goto("/")

		await expectFallbackPicture(page, /at night/i, /\/night-portrait\.webp$/)
	})
})
