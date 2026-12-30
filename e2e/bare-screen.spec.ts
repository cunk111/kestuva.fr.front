import { expect, test } from "@playwright/test"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

for (const { name, viewport } of [
	{ name: "a computer", viewport: { width: 1280, height: 720 } },
	{ name: "a phone", viewport: { width: 390, height: 844 } },
]) {
	test.describe(`Bare screen, on ${name}`, () => {
		test.use({ viewport })

		test("has the two toggles and the Menu, and no button to turn or tilt the view (spec 006, AC1.1)", async ({
			page,
		}) => {
			await page.goto("/")
			await expect(page.getByRole("img", { name: /island/i })).toBeVisible({
				timeout: SCENE_TIMEOUT_MS,
			})

			await expect(page.getByRole("radiogroup")).toBeVisible()
			await expect(
				page.getByRole("button", { name: "Pause animation" }),
			).toBeVisible()
			await expect(
				page.getByRole("button", { name: "Menu", exact: true }),
			).toBeVisible()
			await expect(page.getByRole("button")).toHaveCount(2)
		})
	})
}

test.describe("Toggles on a phone", () => {
	test.use({ viewport: { width: 390, height: 844 } })

	test("are side by side near the bottom, in the middle (spec 006, AC1.3)", async ({
		page,
	}) => {
		await page.goto("/")

		const theme = await page.getByRole("radiogroup").boundingBox()
		const pause = await page
			.getByRole("button", { name: "Pause animation" })
			.boundingBox()
		if (theme === null || pause === null) {
			throw new Error("A control has no place on the page.")
		}
		const right = pause.x + pause.width
		expect((theme.x + right) / 2).toBeCloseTo(390 / 2, 0)
		expect(pause.x).toBeGreaterThanOrEqual(theme.x + theme.width)
		expect(theme.y).toBeGreaterThan(844 * 0.85)
		expect(theme.y + theme.height).toBeLessThan(844)
		expect(
			Math.abs(theme.y + theme.height / 2 - pause.y - pause.height / 2),
		).toBeLessThan(2)
	})
})
