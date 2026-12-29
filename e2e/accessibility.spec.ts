import AxeBuilder from "@axe-core/playwright"
import { expect, type Locator, type Page, test } from "@playwright/test"
import { holdGraphicScene } from "./hold-graphic-scene"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

const THEMES = ["Day", "Dusk", "Night"] as const

const SCREENS = [
	{ name: "desktop", viewport: { width: 1280, height: 720 } },
	{ name: "phone", viewport: { width: 390, height: 844 } },
] as const

const scene = (page: Page) => page.getByRole("img", { name: /island/i })
const pauseToggle = (page: Page) =>
	page.getByRole("button", { name: "Pause animation" })

async function openScene(page: Page) {
	await page.goto("/")
	await expect(scene(page)).toBeVisible({ timeout: SCENE_TIMEOUT_MS })
}

async function expectNoViolationInAnyTheme(page: Page) {
	for (const theme of THEMES) {
		await test.step(theme, async () => {
			const option = page.getByRole("radio", { name: theme })
			await option.click()
			await expect(option).toBeChecked()
			// On its way, the pill of the Theme toggle is not behind any name yet.
			await page
				.getByRole("radiogroup")
				.evaluate((group) =>
					Promise.all(
						group
							.getAnimations({ subtree: true })
							.map(({ finished }) => finished),
					),
				)

			const { violations } = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
				.analyze()

			expect(violations).toEqual([])
		})
	}
}

for (const { name, viewport } of SCREENS) {
	test.describe(`WCAG 2.2 AA audit by axe, on a ${name} (AC5.1)`, () => {
		test.use({ viewport })

		test("spinner, in the three Themes", async ({ page }) => {
			await holdGraphicScene(page)
			await page.goto("/")

			await expectNoViolationInAnyTheme(page)

			await expect(page.getByRole("status", { name: "Loading" })).toBeVisible()
		})

		test("Graphic Scene, playing then paused, in the three Themes", async ({
			page,
		}) => {
			// Six audits while software WebGL draws a full screen.
			test.setTimeout(90_000)
			await openScene(page)

			await expectNoViolationInAnyTheme(page)

			await pauseToggle(page).click()
			await expect(pauseToggle(page)).toHaveAttribute("aria-pressed", "true")
			await expectNoViolationInAnyTheme(page)
		})

		test("Graphic Scene tilted to 5 and to 89 degrees, in the three Themes (spec 002, D13)", async ({
			page,
		}) => {
			test.setTimeout(90_000)
			await openScene(page)
			await pauseToggle(page).click()

			for (let step = 0; step < 2; step += 1) {
				await page.keyboard.press("ArrowDown")
			}
			await expectNoViolationInAnyTheme(page)

			// The Theme toggle has the focus, and keeps its arrow keys.
			await pauseToggle(page).focus()
			for (let step = 0; step < 9; step += 1) {
				await page.keyboard.press("ArrowUp")
			}
			await expectNoViolationInAnyTheme(page)
		})

		test("Fallback picture, in the three Themes", async ({ page }) => {
			await page.emulateMedia({ reducedMotion: "reduce" })
			await page.goto("/")

			await expectNoViolationInAnyTheme(page)

			await expect(page.locator("picture").getByRole("img")).toBeVisible()
		})
	})
}

// The control and what is just around it, once its colours have stopped fading.
async function pictureOf(page: Page, control: Locator) {
	const box = await control.boundingBox()
	if (box === null) {
		throw new Error("The control has no bounding box: it is not rendered.")
	}
	const margin = 4
	const picture = await page.screenshot({
		animations: "disabled",
		clip: {
			x: box.x - margin,
			y: box.y - margin,
			width: box.width + 2 * margin,
			height: box.height + 2 * margin,
		},
	})
	return picture.toString("base64")
}

// How many pixels differ by at least 3:1 between two pictures, with the contrast formula of WCAG.
// The browser decodes the pictures, which saves a library.
function countContrastingPixels(page: Page, pictures: [string, string]) {
	return page.evaluate(async (sources) => {
		const luminancesOf = async (source: string) => {
			const image = new Image()
			image.src = `data:image/png;base64,${source}`
			await image.decode()
			const context = new OffscreenCanvas(image.width, image.height).getContext(
				"2d",
			)
			if (context === null) {
				throw new Error("This browser cannot read pictures.")
			}
			context.drawImage(image, 0, 0)
			const { data } = context.getImageData(0, 0, image.width, image.height)
			const channel = (index: number) => {
				const value = (data[index] ?? 0) / 255
				return value <= 0.04045
					? value / 12.92
					: ((value + 0.055) / 1.055) ** 2.4
			}
			return Array.from(
				{ length: data.length / 4 },
				(_, pixel) =>
					0.2126 * channel(pixel * 4) +
					0.7152 * channel(pixel * 4 + 1) +
					0.0722 * channel(pixel * 4 + 2),
			)
		}
		const [before, after] = await Promise.all(sources.map(luminancesOf))
		if (before === undefined || after === undefined) {
			throw new Error("Two pictures are needed.")
		}
		return before.filter((luminance, pixel) => {
			const other = after[pixel] ?? 0
			const lighter = Math.max(luminance, other)
			const darker = Math.min(luminance, other)
			return (lighter + 0.05) / (darker + 0.05) >= 3
		}).length
	}, pictures)
}

// axe does not look at the focus style.
test.describe("Keyboard focus", () => {
	test.use({ viewport: { width: 640, height: 400 } })

	test("is easy to see on every control, in the three Themes (AC5.1, AC5.2)", async ({
		page,
	}) => {
		await openScene(page)
		// Paused, so that only the focus changes between two pictures.
		await pauseToggle(page).click()

		for (const theme of THEMES) {
			const option = page.getByRole("radio", { name: theme })
			await option.click()
			const controls = [
				{
					name: "Theme toggle",
					focused: option,
					shown: page.locator("label", { has: option }),
				},
				{
					name: "Pause toggle",
					focused: pauseToggle(page),
					shown: pauseToggle(page),
				},
				{
					name: "Graphic Scene",
					focused: page.getByRole("application"),
					shown: page.getByRole("application"),
				},
			]

			for (const { name, focused, shown } of controls) {
				await focused.blur()
				const before = await pictureOf(page, shown)
				// A key first: browsers show the focus only to those who use the keyboard.
				await page.keyboard.press("Shift")
				await focused.focus()
				const after = await pictureOf(page, shown)

				// A line one pixel thick around the smallest control, 40 by 40 pixels, has about 150.
				expect
					.soft(
						await countContrastingPixels(page, [before, after]),
						`${name}, in ${theme}`,
					)
					.toBeGreaterThan(200)
			}
		}
	})
})
