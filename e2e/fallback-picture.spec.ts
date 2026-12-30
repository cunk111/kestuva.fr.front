import { expect, type Page, test } from "@playwright/test"
import { fixDate } from "./fix-date"
import { measureContrasts } from "./measure-contrast"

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
	// Only the Menu: a picture has nothing to pause.
	await expect(
		page.getByRole("button", { name: "Menu", exact: true }),
	).toBeVisible()
	await expect(page.getByRole("button")).toHaveCount(1)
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

const LINES = ["NO MAN", "is an island", "— John Donne"] as const

test.describe("Quote with the Fallback picture", () => {
	test.use({ timezoneId: "Europe/Paris" })
	test.beforeEach(async ({ page }) => {
		await page.emulateMedia({ reducedMotion: "reduce" })
		await fixDate(page, NIGHT)
	})

	test("is text on a tall screen and a part of the picture on a wide one, without a reload (spec 005, AC4.3)", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 })
		await page.goto("/")
		for (const line of LINES) {
			await expect(page.getByText(line)).toBeInViewport({ ratio: 1 })
		}

		await page.setViewportSize({ width: 844, height: 390 })
		for (const line of LINES) {
			await expect(page.getByText(line)).toHaveCount(0)
		}
	})

	for (const { name, width, height } of [
		{ name: "computer", width: 1280, height: 720 },
		{ name: "phone on its side", width: 844, height: 390 },
		{ name: "wide screen", width: 1720, height: 720 },
		{ name: "very wide screen", width: 1920, height: 540 },
	]) {
		test(`is whole in the picture of a ${name} (spec 005, AC4.3)`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height })
			await page.goto("/")
			await expectFallbackPicture(page, /at night/i, /\/night\.webp$/)

			const visible = await picture(page).evaluate((element) => {
				if (!(element instanceof HTMLImageElement)) {
					throw new Error("The picture is not an image.")
				}
				const scale = Math.max(
					element.width / element.naturalWidth,
					element.height / element.naturalHeight,
				)
				const share = element.height / (element.naturalHeight * scale)
				const [, down = ""] =
					getComputedStyle(element).objectPosition.split(" ")
				const top = (Number.parseFloat(down) / 100) * (1 - share)
				return { top, bottom: top + share }
			})

			// Where the words are in the three wide pictures, from the top to the bottom, with their halo.
			expect(visible.top).toBeLessThan(0.1)
			expect(visible.bottom).toBeGreaterThan(0.36)
		})
	}

	for (const { name, viewport } of [
		{ name: "a phone", viewport: { width: 390, height: 844 } },
		{ name: "a tablet", viewport: { width: 768, height: 1024 } },
		{ name: "a nearly square window", viewport: { width: 890, height: 900 } },
	]) {
		test(`has the contrast of WCAG 2.2 AA on ${name}, in the three Themes (spec 005, AC4.2, AC4.3)`, async ({
			page,
		}) => {
			await page.setViewportSize(viewport)
			await page.goto("/")
			for (const theme of ["Day", "Dusk", "Night"] as const) {
				await page.getByRole("radio", { name: theme }).click()
				await expectFallbackPicture(
					page,
					new RegExp(theme, "i"),
					new RegExp(`/${theme.toLowerCase()}-portrait\\.webp$`),
				)
				for (const [line, least] of [
					// Large text, then small text.
					[LINES[0], 3],
					[LINES[1], 3],
					[LINES[2], 4.5],
				] as const) {
					await expect(page.getByText(line)).toBeVisible()
					const contrasts = await measureContrasts(page.getByText(line))
					expect(contrasts.length).toBeGreaterThan(100)
					// All but the lowest 1 %, as over the Graphic Scene.
					const low = contrasts[Math.floor(contrasts.length / 100)]
					expect.soft(low, `${line}, ${theme}`).toBeGreaterThanOrEqual(least)
				}
			}
		})
	}
})
