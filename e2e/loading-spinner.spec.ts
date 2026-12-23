import AxeBuilder from "@axe-core/playwright"
import { expect, type Locator, type Page, test } from "@playwright/test"
import { holdGraphicScene } from "./hold-graphic-scene"

async function centreOf(locator: Locator) {
	const box = await locator.boundingBox()
	if (box === null) {
		throw new Error("The element has no bounding box: it is not rendered.")
	}
	return { x: box.x + box.width / 2, y: box.y + box.height / 2, box }
}

function viewportCentre(page: Page) {
	const viewport = page.viewportSize()
	if (viewport === null) {
		throw new Error("The page has no viewport.")
	}
	return { x: viewport.width / 2, y: viewport.height / 2 }
}

test.describe("Loading spinner", () => {
	test.beforeEach(async ({ page }) => {
		await holdGraphicScene(page)
		await page.goto("/")
	})

	test("is announced as Loading and sits in the centre of the screen (AC4.1, AC5.5)", async ({
		page,
	}) => {
		const spinner = page.getByRole("status", { name: "Loading" })
		await expect(spinner).toBeVisible()

		const centre = await centreOf(spinner)
		const expected = viewportCentre(page)
		expect(Math.abs(centre.x - expected.x)).toBeLessThanOrEqual(2)
		expect(Math.abs(centre.y - expected.y)).toBeLessThanOrEqual(2)
	})

	test("is big and turns slowly and smoothly (AC4.1)", async ({ page }) => {
		const ring = page.getByTestId("spinner-ring")
		await expect(ring).toBeVisible()

		const { box } = await centreOf(ring)
		expect(box.width).toBeGreaterThanOrEqual(96)

		const animation = await ring.evaluate((element) => {
			const style = getComputedStyle(element)
			return {
				name: style.animationName,
				duration: Number.parseFloat(style.animationDuration),
				timing: style.animationTimingFunction,
				iterations: style.animationIterationCount,
			}
		})
		expect(animation.name).not.toBe("none")
		expect(animation.duration).toBeGreaterThanOrEqual(2)
		expect(animation.timing).toBe("linear")
		expect(animation.iterations).toBe("infinite")
	})

	test('has "zzzz" rising from its centre, hidden from screen readers (AC4.1)', async ({
		page,
	}) => {
		const bubbles = page.getByTestId("spinner-sleep-bubbles")
		await expect(bubbles).toHaveAttribute("aria-hidden", "true")

		const ring = await centreOf(page.getByTestId("spinner-ring"))
		const origin = await centreOf(bubbles)
		expect(Math.abs(origin.x - ring.x)).toBeLessThanOrEqual(2)

		await expect(bubbles.locator("svg")).toHaveCount(4)
	})

	test("renders without console errors, so no hydration mismatch", async ({
		page,
	}) => {
		const errors: string[] = []
		page.on("console", (message) => {
			if (message.type() === "error") {
				errors.push(message.text())
			}
		})

		await page.reload()
		await expect(page.getByRole("status", { name: "Loading" })).toBeVisible()
		await page.waitForTimeout(1_000)

		expect(errors).toEqual([])
	})

	test("has no WCAG 2.2 AA violation detected by axe (AC5.1, spinner state)", async ({
		page,
	}) => {
		await expect(page.getByRole("status", { name: "Loading" })).toBeVisible()

		const results = await new AxeBuilder({ page })
			.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
			.analyze()

		expect(results.violations).toEqual([])
	})
})

// The scene keeps JavaScript busy while it starts, so the letters must not need it.
test.describe("Loading spinner without JavaScript", () => {
	test.use({ javaScriptEnabled: false })

	test("goes on for ever, its letters rising one after another (AC4.1)", async ({
		page,
	}) => {
		await page.goto("/")
		await page.waitForTimeout(10_000)

		const letters = await page
			.getByTestId("spinner-sleep-bubbles")
			.evaluate((bubbles) =>
				Array.from(bubbles.children, (letter) => {
					const [animation] = letter.getAnimations()
					return {
						state: animation?.playState,
						livesSpent: animation?.effect?.getComputedTiming().currentIteration,
						progress: animation?.effect?.getComputedTiming().progress ?? 0,
						height:
							bubbles.getBoundingClientRect().bottom -
							letter.getBoundingClientRect().bottom,
					}
				}),
			)

		expect(letters).toHaveLength(4)
		for (const { state, livesSpent } of letters) {
			expect(state).toBe("running")
			expect(livesSpent).toBeGreaterThanOrEqual(1)
		}
		// Older letters are higher, and no two are at the same point of their life.
		const byAge = letters.toSorted((a, b) => a.progress - b.progress)
		for (const [index, letter] of byAge.entries()) {
			const younger = byAge[index - 1]
			if (younger !== undefined) {
				expect(letter.progress - younger.progress).toBeCloseTo(0.25, 1)
				expect(letter.height).toBeGreaterThan(younger.height)
			}
		}
	})
})
