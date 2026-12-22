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
		await expect(bubbles).toHaveText("zzzz")
		await expect(bubbles).toHaveAttribute("aria-hidden", "true")

		const ring = await centreOf(page.getByTestId("spinner-ring"))
		const origin = await centreOf(bubbles)
		expect(Math.abs(origin.x - ring.x)).toBeLessThanOrEqual(2)

		const letters = bubbles.locator("span")
		await expect(letters).toHaveCount(4)
		for (const letter of await letters.all()) {
			const name = await letter.evaluate(
				(element) => getComputedStyle(element).animationName,
			)
			expect(name).not.toBe("none")
		}
	})

	test("gives every z a new random life when it dies", async ({ page }) => {
		const letters = page.getByTestId("spinner-sleep-bubbles").locator("span")
		const styles = () =>
			letters.evaluateAll((elements) =>
				elements.map((element) => element.getAttribute("style")),
			)
		const before = await styles()

		// The last first-born letter starts after 2.25 s and lives at most 5.4 s: 7.65 s, plus a margin.
		await page.waitForTimeout(8_500)
		const after = await styles()

		expect(after).toHaveLength(4)
		for (const style of after) {
			expect(before).not.toContain(style)
		}
		expect(new Set(after).size).toBe(4)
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
