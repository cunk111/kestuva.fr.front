import { randomBytes } from "node:crypto"
import AxeBuilder from "@axe-core/playwright"
import { expect, type Page, test } from "@playwright/test"
import { fixDate } from "./fix-date"

// The Products are those of e2e/products.json. The first one has the identifier of a real Product, whose
// picture and object it borrows.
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
			/^Test chest€15\s*1\.5 DoubloonsSold out$/,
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

test.describe("The page of a Product, with the real back", () => {
	test("opens from the Catalogue, and leads back to it and to the island (AC1.3, AC2.3, AC3.1)", async ({
		page,
	}) => {
		await page.goto("/shop")
		await page.getByRole("link", { name: "Test hook" }).click()

		await expect(page).toHaveURL("/shop/spare-hook")
		await expect(page).toHaveTitle("Test hook, Shop on Kestuv'Island")
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(
			"Test hook",
		)
		await expect(page.getByRole("main")).toContainText(
			/Holds nothing but the tests\.€24\s*2\.4 DoubloonsIn stock/,
		)
		await expect(
			page.getByRole("link", { name: "The island" }),
		).toHaveAttribute("href", "/")

		await page.getByRole("link", { name: "Shop", exact: true }).click()
		await expect(page).toHaveURL("/shop")
		await expect(catalogue(page)).toHaveCount(3)
		await page.goBack()
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(
			"Test hook",
		)
	})

	test("opens with the keyboard, even sold out (AC4.1, AC5.2)", async ({
		page,
	}) => {
		await page.goto("/shop")
		await expect(catalogue(page)).toHaveCount(3)
		// The island, then the three Products.
		for (let press = 0; press < 4; press++) {
			await page.keyboard.press("Tab")
		}
		await expect(page.getByRole("link", { name: "Test chest" })).toBeFocused()
		await page.keyboard.press("Enter")

		await expect(page).toHaveURL("/shop/empty-treasure-chest")
		await expect(page.getByRole("article")).toContainText("Sold out")
	})

	for (const productId of ["no-such-thing", "Not_an-Identifier"]) {
		test(`says that "${productId}" does not exist, and leads to the Catalogue (AC3.3)`, async ({
			page,
		}) => {
			await page.goto(`/shop/${productId}`)
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(
				"This Product does not exist",
			)
			await expect(page).toHaveTitle("Unknown Product, Shop on Kestuv'Island")

			await page.getByRole("link", { name: "See all the Products" }).click()
			await expect(page).toHaveURL("/shop")
			await expect(catalogue(page)).toHaveCount(3)
		})
	}
})

test.describe("The object of a Product", () => {
	// Software WebGL compiles the shaders slowly on a CI runner.
	const OBJECT_TIMEOUT_MS = 30_000
	const CLOSED_CHEST = "/objects/sea-chest-closed.webp"
	const picture = (page: Page) =>
		page.getByRole("img", { name: "A steel hook" })

	// Two pictures of the Product, taken a second apart.
	async function isMoving(page: Page) {
		const product = page.getByRole("article")
		const before = await product.screenshot()
		await page.waitForTimeout(1_000)
		return !before.equals(await product.screenshot())
	}

	// From here on, only the test moves the clock of the page, from the first moment of the scene: a slow
	// computer then shows the same moments as a fast one.
	async function startClock(page: Page) {
		await page.clock.pauseAt(Date.now() + 60_000)
		await expect
			.poll(
				async () => {
					await page.clock.fastForward(20)
					return button(page, "Pause animation").isVisible()
				},
				{ timeout: OBJECT_TIMEOUT_MS, intervals: [50] },
			)
			.toBe(true)
	}

	async function pass(page: Page, seconds: number) {
		for (let step = 0; step < seconds * 10; step += 1) {
			await page.clock.fastForward(100)
		}
		// What the last step drew is on the screen.
		await page.waitForTimeout(200)
	}

	test("comes out of the Sea chest, and stops with the Pause toggle (AC1.1, AC3.2)", async ({
		page,
	}) => {
		// A CI runner draws each picture slowly.
		test.slow()
		await page.setViewportSize({ width: 400, height: 700 })
		await page.clock.install()
		await page.goto("/shop/spare-hook")
		// Instead of the Product, until the scene is ready, but with its description (AC1.4, AC3.3).
		await expect(picture(page)).toHaveAttribute("src", CLOSED_CHEST)
		const pause = button(page, "Pause animation")
		await startClock(page)

		// The sky over the closed Sea chest.
		const scene = await page.locator("canvas").boundingBox()
		if (scene === null) {
			throw new Error("The scene has no place on the page.")
		}
		const sky = () =>
			page.screenshot({
				clip: {
					x: scene.x + scene.width * 0.3,
					y: scene.y + scene.height * 0.2,
					width: scene.width * 0.4,
					height: scene.height * 0.25,
				},
			})
		const empty = await sky()
		await pause.click()
		await pass(page, 3)
		expect(empty.equals(await sky())).toBe(true)

		await pause.click()
		await pass(page, 3)
		const withProduct = await sky()
		expect(empty.equals(withProduct)).toBe(false)

		// Then it turns.
		await pass(page, 1)
		expect(withProduct.equals(await sky())).toBe(false)
	})

	test("plays again when another Product opens, and after a visit to the Catalogue (AC1.3)", async ({
		page,
	}) => {
		test.slow()
		await page.setViewportSize({ width: 640, height: 400 })
		await page.goto("/shop/spare-hook")
		const pause = button(page, "Pause animation")
		await expect(pause).toBeVisible({ timeout: OBJECT_TIMEOUT_MS })
		expect(await isMoving(page)).toBe(true)

		await page.getByRole("link", { name: "Shop", exact: true }).click()
		await expect(catalogue(page)).toHaveCount(3)
		await page.getByRole("link", { name: /Test chest/ }).click()
		await expect(page.getByRole("img", { name: "A steel hook" })).toHaveCount(0)
		await expect(pause).toBeVisible({ timeout: OBJECT_TIMEOUT_MS })
		expect(await isMoving(page)).toBe(true)

		await page.goBack()
		await expect(catalogue(page)).toHaveCount(3)
		await page.goBack()
		await expect(picture(page)).toHaveAttribute("src", CLOSED_CHEST)
		await expect(pause).toBeVisible({ timeout: OBJECT_TIMEOUT_MS })
		expect(await isMoving(page)).toBe(true)
	})

	test("lets the Soot balls run over a page that still works, until they have left (AC2.2, AC3.1, AC3.4)", async ({
		page,
	}) => {
		// A CI runner draws each picture slowly.
		test.slow()
		await page.setViewportSize({ width: 400, height: 700 })
		await page.clock.install()
		await page.goto("/shop/empty-treasure-chest")
		await startClock(page)

		const soot = page.locator("canvas").nth(1)
		const before = await page.getByRole("article").screenshot()
		await pass(page, 3)
		await expect(soot).toBeVisible()
		expect(before.equals(await page.getByRole("article").screenshot())).toBe(
			false,
		)
		const overflow = await page.evaluate(
			() =>
				document.documentElement.scrollWidth -
				document.documentElement.clientWidth,
		)
		expect(overflow).toBeLessThanOrEqual(0)

		// Playwright refuses to click when something else would receive the click.
		await button(page, "Pause animation").click()
		await button(page, "Pause animation").click()
		await pass(page, 14)
		// The chest and its leaf stay.
		await expect(page.locator("canvas")).toHaveCount(1)
	})

	test("lets somebody go back to the Catalogue while the Soot balls run (AC3.1)", async ({
		page,
	}) => {
		test.slow()
		await page.setViewportSize({ width: 400, height: 700 })
		await page.clock.install()
		await page.goto("/shop/empty-treasure-chest")
		await startClock(page)
		await pass(page, 3)
		await expect(page.locator("canvas")).toHaveCount(2)

		await page.clock.resume()
		await page.getByRole("link", { name: "Shop", exact: true }).click()
		await expect(catalogue(page)).toHaveCount(3)
	})

	test("stays a picture of the Product for those who ask for less motion (AC1.5)", async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: "reduce" })
		await page.goto("/shop/spare-hook")

		await expect(picture(page)).toBeVisible()
		// Read by the browser, not only named.
		await expect(picture(page)).not.toHaveJSProperty("naturalWidth", 0)
		await expect(picture(page)).toHaveJSProperty(
			"currentSrc",
			new URL("/objects/spare-hook.webp", page.url()).href,
		)
		await page.waitForLoadState("networkidle")
		await expect(page.locator("canvas")).toHaveCount(0)
		await expect(button(page, "Pause animation")).toHaveCount(0)
	})
})

// Paris, where the hour gives the Theme.
for (const { theme, now } of [
	{ theme: "Day", now: "2026-06-21T12:00:00Z" },
	{ theme: "Dusk", now: "2026-06-21T20:15:00Z" },
	{ theme: "Night", now: "2026-06-21T23:30:00Z" },
]) {
	// Without a session: anybody can open these addresses (AC3.2).
	for (const { address, heading } of [
		{ address: "/shop", heading: "Shop" },
		{ address: "/shop/spare-hook", heading: "Test hook" },
		{
			address: "/shop/test-map",
			heading: "Test map with a very long name, folded many times over",
		},
		{
			address: "/shop/no-such-thing",
			heading: "This Product does not exist",
		},
	]) {
		test.describe(`${address} opened from its address, at ${theme}`, () => {
			test.use({ timezoneId: "Europe/Paris" })

			test.beforeEach(async ({ page }) => {
				await fixDate(page, now)
				await page.goto(address)
				await expect(page.getByRole("main")).toHaveAttribute(
					"data-theme",
					theme,
				)
				await expect(page.getByRole("heading", { level: 1 })).toHaveText(
					heading,
				)
				await expect(page.getByRole("status")).toHaveCount(0)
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
}
