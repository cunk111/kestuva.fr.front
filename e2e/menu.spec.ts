import AxeBuilder from "@axe-core/playwright"
import { expect, type Page, test } from "@playwright/test"
import { measureContrasts } from "./measure-contrast"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

const THEMES = ["Day", "Dusk", "Night"] as const

const menuButton = (page: Page) =>
	page.getByRole("button", { name: "Menu", exact: true })
const menu = (page: Page) => page.getByRole("menu")
const entry = (page: Page) => page.getByRole("menuitem", { name: "Sign in" })

async function boxOf(page: Page, control: ReturnType<typeof menu>) {
	const box = await control.boundingBox()
	const viewport = page.viewportSize()
	if (box === null || viewport === null) {
		throw new Error("The control has no place on the page.")
	}
	return { ...box, right: viewport.width - box.x - box.width }
}

async function openPausedScene(page: Page) {
	await page.goto("/")
	await expect(page.getByRole("img", { name: /island/i })).toBeVisible({
		timeout: SCENE_TIMEOUT_MS,
	})
	await page.getByRole("button", { name: "Pause animation" }).click()
}

for (const { name, viewport } of [
	{ name: "a computer", viewport: { width: 1000, height: 640 } },
	{ name: "a small phone", viewport: { width: 320, height: 568 } },
]) {
	test.describe(`Menu, on ${name}`, () => {
		// A picture instead of the scene: nothing here depends on it.
		test.use({ viewport, contextOptions: { reducedMotion: "reduce" } })

		test("opens under its button, near the top right corner (AC1.1, AC1.2)", async ({
			page,
		}) => {
			await page.goto("/")
			const button = await boxOf(page, menuButton(page))
			expect(button.y).toBeLessThan(24)
			expect(button.right).toBeLessThan(24)
			expect(Math.min(button.width, button.height)).toBeGreaterThanOrEqual(44)
			await expect(menu(page)).toHaveCount(0)

			await menuButton(page).click()

			await expect(menu(page)).toBeVisible()
			await expect(page.getByRole("menuitem")).toHaveCount(2)
			const panel = await boxOf(page, menu(page))
			expect(panel.y).toBeGreaterThanOrEqual(button.y + button.height)
			expect(panel.right).toBeCloseTo(button.right, 0)
			expect((await boxOf(page, entry(page))).height).toBeGreaterThanOrEqual(44)
		})
	})
}

test.describe("Menu", () => {
	test.use({ viewport: { width: 640, height: 400 } })

	test("closes with a tap outside, which does not move the view (AC1.3)", async ({
		page,
	}) => {
		await openPausedScene(page)
		// Near the edge, where a tap turns the view (spec 006).
		const seen = () =>
			page.screenshot({ clip: { x: 0, y: 100, width: 300, height: 200 } })
		// The last picture before the pause may still be on its way.
		await page.waitForTimeout(500)
		const before = await seen()

		await menuButton(page).click()
		await expect(menu(page)).toBeVisible()
		await page.mouse.click(20, 200)

		await expect(menu(page)).toHaveCount(0)
		await expect(page).toHaveURL("/")
		await page.waitForTimeout(1_000)
		expect(before.equals(await seen())).toBe(true)
	})

	test("works with the keyboard only (AC1.3, D10)", async ({ page }) => {
		await page.goto("/")
		const shop = page.getByRole("menuitem", { name: "Shop" })
		await menuButton(page).focus()
		await page.keyboard.press("Enter")
		await expect(shop).toBeFocused()

		await page.keyboard.press("Escape")
		await expect(menu(page)).toHaveCount(0)
		await expect(menuButton(page)).toBeFocused()

		await page.keyboard.press("Enter")
		await expect(shop).toBeFocused()
		await page.keyboard.press("ArrowDown")
		await expect(entry(page)).toBeFocused()
		await page.keyboard.press("Enter")
		await expect(page).toHaveURL("/sign-in")
	})

	test("meets WCAG 2.2 AA when it is open, on any scene and in every Theme (AC5.3)", async ({
		page,
	}) => {
		test.slow()
		await openPausedScene(page)
		// A colour that fades would be measured half way.
		await page.addStyleTag({
			content: "* { transition: none !important; } canvas { opacity: 0; }",
		})

		for (const theme of THEMES) {
			await page.getByRole("radio", { name: theme }).click()
			await menuButton(page).click()
			await expect(entry(page)).toBeVisible()
			const { violations } = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
				.analyze()
			expect.soft(violations, theme).toEqual([])

			for (const behind of ["#000", "#808080", "#fff"]) {
				await page.getByRole("application").evaluate((scene, colour) => {
					scene.style.background = colour
				}, behind)
				// With the mouse on it, then away from it.
				for (const place of ["on", "away"] as const) {
					if (place === "on") {
						await entry(page).hover()
					} else {
						await page.mouse.move(10, 200)
					}
					const [lowest] = await measureContrasts(entry(page))
					expect
						.soft(lowest, `${theme} on ${behind}, mouse ${place}`)
						.toBeGreaterThanOrEqual(4.5)
				}
			}
			await page.keyboard.press("Escape")
			await expect(menu(page)).toHaveCount(0)
		}
	})

	test("meets WCAG 2.2 AA with a long name and a failure, in every Theme (AC5.3, spec 009, D13)", async ({
		page,
	}) => {
		test.slow()
		// The longest name that a User can have.
		const name = "Marie Wilhelmine Henriette Crusoe of Speyside Port"
		await page.route("**/api/session", (route) =>
			route.request().method() === "DELETE"
				? route.fulfill({ status: 502 })
				: route.fulfill({ json: { user: { name } } }),
		)
		await openPausedScene(page)
		await page.addStyleTag({
			content: "* { transition: none !important; } canvas { opacity: 0; }",
		})

		for (const theme of THEMES) {
			await page.getByRole("radio", { name: theme }).click()
			await menuButton(page).click()
			await page.getByRole("menuitem", { name: "Sign out" }).click()
			const failure = menu(page).getByText(
				"You are still signed in. Try again.",
			)
			await expect(failure).toBeVisible()
			const { violations } = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
				.analyze()
			expect.soft(violations, theme).toEqual([])

			for (const behind of ["#000", "#fff"]) {
				await page.getByRole("application").evaluate((scene, colour) => {
					scene.style.background = colour
				}, behind)
				for (const words of [failure, menu(page).getByText(name)]) {
					const [lowest] = await measureContrasts(words)
					expect
						.soft(lowest, `${theme} on ${behind}`)
						.toBeGreaterThanOrEqual(4.5)
				}
			}
			await page.keyboard.press("Escape")
			await expect(menu(page)).toHaveCount(0)
		}
	})
})
