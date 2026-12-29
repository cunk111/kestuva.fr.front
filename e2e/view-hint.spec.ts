import AxeBuilder from "@axe-core/playwright"
import { expect, type Page, test } from "@playwright/test"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

const hint = (page: Page) =>
	page.getByText(/near an edge .*to look around/).filter({ visible: true })

const lights = (page: Page) => page.locator("[data-edge]")

async function openScene(page: Page) {
	await page.goto("/")
	await expect(page.getByRole("img", { name: /island/i })).toBeVisible({
		timeout: SCENE_TIMEOUT_MS,
	})
}

for (const { name, use, words } of [
	{
		name: "a computer",
		use: { viewport: { width: 1280, height: 720 } },
		words: "Click near an edge or use the arrow keys to look around",
	},
	{
		name: "a phone",
		use: {
			viewport: { width: 390, height: 844 },
			hasTouch: true,
			isMobile: true,
		},
		words: "Tap near an edge to look around",
	},
]) {
	test.describe(`Hint of the first visit, on ${name}`, () => {
		// The other tests start with a browser that has already shown it.
		test.use({ ...use, storageState: { cookies: [], origins: [] } })

		test("is above the toggles, on the screen, and gone at the next visit (spec 006, AC3.6, AC3.7)", async ({
			page,
		}) => {
			await openScene(page)
			await expect(hint(page)).toHaveText(words)

			const box = await hint(page).boundingBox()
			const toggle = await page.getByRole("radiogroup").boundingBox()
			if (box === null || toggle === null) {
				throw new Error(
					"The hint or the Theme toggle has no place on the page.",
				)
			}
			expect(box.y + box.height).toBeLessThanOrEqual(toggle.y)
			expect(box.x).toBeGreaterThanOrEqual(0)
			expect(box.x + box.width).toBeLessThanOrEqual(use.viewport.width)

			await page.reload()
			await expect(page.getByRole("img", { name: /island/i })).toBeVisible({
				timeout: SCENE_TIMEOUT_MS,
			})
			await expect(hint(page)).toHaveCount(0)
		})

		test("lights each edge that a tap can use (spec 006, AC3.6)", async ({
			page,
		}) => {
			await openScene(page)
			await expect(lights(page)).toHaveCount(4)

			const { width, height } = use.viewport
			const places = await lights(page).evaluateAll((all) =>
				all.map((light) => {
					const { left, top, right, bottom } = light.getBoundingClientRect()
					return { left, top, right, bottom }
				}),
			)
			const [left, above, right, below] = places
			expect(left?.left).toBeCloseTo(0, 0)
			expect(above?.top).toBeCloseTo(0, 0)
			expect(right?.right).toBeCloseTo(width, 0)
			expect(below?.bottom).toBeCloseTo(height, 0)
			// Not beyond the zone of the taps, or a tap on the light could do nothing.
			expect(left?.right).toBeLessThanOrEqual(width / 4)
			expect(above?.bottom).toBeLessThanOrEqual(height / 4)
			expect(right?.left).toBeGreaterThanOrEqual((width * 3) / 4)
			expect(below?.top).toBeGreaterThanOrEqual((height * 3) / 4)
		})

		test("goes away on its own (spec 006, AC3.6)", async ({ page }) => {
			await openScene(page)
			await expect(hint(page)).toBeVisible()

			await expect(hint(page)).toHaveCount(0, { timeout: 10_000 })
			await expect(lights(page)).toHaveCount(0)
		})

		test("passes the WCAG 2.2 AA audit by axe (AC5.1)", async ({ page }) => {
			await openScene(page)
			await expect(hint(page)).toBeVisible()

			const { violations } = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
				.analyze()

			expect(violations).toEqual([])
		})
	})
}

test.describe("Hint of the first visit", () => {
	test.use({
		viewport: { width: 640, height: 400 },
		storageState: { cookies: [], origins: [] },
	})

	for (const { way, move } of [
		{
			way: "a drag",
			move: async (page: Page) => {
				await page.mouse.move(320, 200)
				await page.mouse.down()
				await page.mouse.move(380, 200, { steps: 4 })
				await page.mouse.up()
			},
		},
		{
			way: "a click near an edge",
			move: (page: Page) => page.mouse.click(15, 200),
		},
		{
			way: "an arrow key",
			move: (page: Page) => page.keyboard.press("ArrowLeft"),
		},
	]) {
		test(`goes away as soon as ${way} moves the view (spec 006, AC3.6)`, async ({
			page,
		}) => {
			await openScene(page)
			await expect(hint(page)).toBeVisible()

			await move(page)

			// Well before its 8 seconds.
			await expect(hint(page)).toHaveCount(0, { timeout: 2_000 })
			await expect(lights(page)).toHaveCount(0)
		})
	}
})
