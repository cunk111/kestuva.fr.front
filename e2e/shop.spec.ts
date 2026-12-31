import { randomBytes } from "node:crypto"
import AxeBuilder from "@axe-core/playwright"
import { expect, type Page, test } from "@playwright/test"
import { fixDate } from "./fix-date"

// The Products are those of e2e/products.json.
const catalogue = (page: Page) => page.getByRole("listitem")
const button = (page: Page, name: string) =>
	page.getByRole("button", { name, exact: true })

test.describe("The way to the Shop and back, with the real back", () => {
	// A picture instead of the scene, which is slow without a GPU: nothing here depends on it.
	test.use({
		viewport: { width: 640, height: 400 },
		contextOptions: { reducedMotion: "reduce" },
	})

	test("keeps the Theme chosen by hand and the session (AC1.1 to AC1.5)", async ({
		page,
	}) => {
		// Not the address of another test: they do not share the limit on attempts.
		await page.setExtraHTTPHeaders({
			"x-forwarded-for": `10.${[...randomBytes(3)].join(".")}`,
		})
		await page.goto("/sign-in")
		await button(page, "Use the Demo User").click()
		await expect(button(page, "Sign in")).toBeFocused()
		await button(page, "Sign in").click()
		await expect(page).toHaveURL("/")
		// One that the hour did not give.
		const isDusk = await page.getByRole("radio", { name: "Dusk" }).isChecked()
		const theme = isDusk ? "Night" : "Dusk"
		await page.getByRole("radio", { name: theme }).click()

		await button(page, "Menu").click()
		await page.getByRole("menuitem", { name: "Shop" }).click()

		await expect(page).toHaveURL("/shop")
		await expect(page).toHaveTitle("Shop on Kestuv'Island")
		await expect(page.getByRole("heading", { level: 1 })).toHaveText("Shop")
		await expect(catalogue(page)).toHaveText([
			/^Test hook€24\s*2\.4 Doubloons$/,
			/^Test map with a very long name, folded many times over€35\.50\s*3\.55 DoubloonsOnly 3 left$/,
			/^Test rum€15\s*1\.5 DoubloonsSold out$/,
		])
		await expect(page.getByRole("main")).toHaveAttribute("data-theme", theme)

		await page.getByRole("link", { name: "The island" }).click()

		await expect(page).toHaveURL("/")
		await expect(page.getByRole("radio", { name: theme })).toBeChecked()
		await expect(button(page, "Menu")).toBeFocused()
		await button(page, "Menu").click()
		await expect(
			page.getByRole("group", { name: "Robinson Crusoe" }),
		).toBeVisible()
		await page.keyboard.press("Escape")

		await page.goBack()
		await expect(page).toHaveURL("/shop")
		await expect(catalogue(page)).toHaveCount(3)
		await page.goBack()
		await expect(page).toHaveURL("/")
		await expect(page.getByRole("radio", { name: theme })).toBeChecked()
	})
})

// Paris, where the hour gives the Theme.
for (const { theme, now } of [
	{ theme: "Day", now: "2026-06-21T12:00:00Z" },
	{ theme: "Dusk", now: "2026-06-21T20:15:00Z" },
	{ theme: "Night", now: "2026-06-21T23:30:00Z" },
]) {
	test.describe(`Catalogue opened from its address, at ${theme}`, () => {
		test.use({ timezoneId: "Europe/Paris" })

		test.beforeEach(async ({ page }) => {
			await fixDate(page, now)
			await page.goto("/shop")
			await expect(page.getByRole("main")).toHaveAttribute("data-theme", theme)
			await expect(catalogue(page)).toHaveCount(3)
		})

		test("meets WCAG 2.2 AA (AC5.3)", async ({ page }) => {
			const { violations } = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
				.analyze()
			expect(violations).toEqual([])
		})

		for (const width of [320, 1280]) {
			test(`fits in ${width} pixels, without scrolling sideways (AC5.1)`, async ({
				page,
			}) => {
				await page.setViewportSize({ width, height: 640 })
				const overflow = await page.evaluate(
					() =>
						document.documentElement.scrollWidth -
						document.documentElement.clientWidth,
				)
				expect(overflow).toBeLessThanOrEqual(0)
			})
		}
	})
}
