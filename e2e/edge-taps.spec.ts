import { expect, type Page, test } from "@playwright/test"
import { fixDate } from "./fix-date"
import { fixRandom } from "./fix-random"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

// On a slow CI runner, 10 seconds were once not enough to see the view stand still.
const STOP_TIMEOUT_MS = 20_000

// At night the sky is full of stars. They never move, so when they do on the screen, the view has
// moved.
const stars = (page: Page) =>
	page.screenshot({ clip: { x: 0, y: 0, width: 300, height: 40 } })

async function expectToStop(page: Page) {
	await expect
		.poll(
			async () => {
				const before = await stars(page)
				await page.waitForTimeout(1_000)
				return before.equals(await stars(page))
			},
			{ timeout: STOP_TIMEOUT_MS },
		)
		.toBe(true)
}

// Paused, so that only a tap, a click or a drag moves the view (spec 006, AC3.5).
async function openPausedAtNight(page: Page) {
	await fixDate(page, "2026-06-21T23:30:00+02:00")
	await fixRandom(page)
	await page.goto("/")
	await expect(page.getByRole("img", { name: /island/i })).toBeVisible({
		timeout: SCENE_TIMEOUT_MS,
	})
	const pauseToggle = page.getByRole("button", { name: "Pause animation" })
	await pauseToggle.click()
	await expect(pauseToggle).toHaveAttribute("aria-pressed", "true")
	await expectToStop(page)
}

type Place = { x: number; y: number }

const SCREENS = [
	{
		name: "a click",
		// Software WebGL draws a small picture more than twice as fast as a full screen.
		use: { viewport: { width: 640, height: 400 } },
		press: (page: Page, { x, y }: Place) => page.mouse.click(x, y),
		// Clear of the toggles and the buttons.
		places: {
			middle: { x: 320, y: 200 },
			left: { x: 15, y: 200 },
			right: { x: 625, y: 200 },
			top: { x: 320, y: 15 },
			bottom: { x: 200, y: 385 },
		},
	},
	{
		name: "a tap",
		use: {
			viewport: { width: 390, height: 844 },
			hasTouch: true,
			isMobile: true,
		},
		press: (page: Page, { x, y }: Place) => page.touchscreen.tap(x, y),
		places: {
			middle: { x: 195, y: 420 },
			left: { x: 15, y: 420 },
			right: { x: 375, y: 420 },
			top: { x: 195, y: 80 },
			bottom: { x: 195, y: 740 },
		},
	},
] as const

for (const { name, use, press, places } of SCREENS) {
	test.describe(`Moving the view with ${name}`, () => {
		test.describe.configure({ timeout: 60_000 })
		test.use({ timezoneId: "Europe/Paris", ...use })

		test("near an edge moves it by one step, there and back, but not in the middle (spec 006, AC3.1 to AC3.3, AC3.5)", async ({
			page,
		}) => {
			await openPausedAtNight(page)
			const before = await stars(page)

			await press(page, places.middle)
			await expectToStop(page)
			expect((await stars(page)).equals(before)).toBe(true)

			for (const [there, back] of [
				[places.right, places.left],
				[places.top, places.bottom],
			] as const) {
				await press(page, there)
				await expectToStop(page)
				expect((await stars(page)).equals(before)).toBe(false)
				await press(page, back)
				await expect
					.poll(async () => (await stars(page)).equals(before))
					.toBe(true)
			}
		})
	})
}

test.describe("Dragging the view", () => {
	test.describe.configure({ timeout: 60_000 })
	test.use({
		timezoneId: "Europe/Paris",
		viewport: { width: 640, height: 400 },
	})

	test("does not move it by one more step when the release is near an edge (spec 006, AC3.4)", async ({
		page,
	}) => {
		await openPausedAtNight(page)
		const before = await stars(page)

		await page.mouse.move(320, 200)
		await page.mouse.down()
		await page.mouse.move(625, 200, { steps: 4 })
		await page.mouse.up()
		await expectToStop(page)
		expect((await stars(page)).equals(before)).toBe(false)

		// The same way back, released in the middle: only a step would keep the view away.
		await page.mouse.down()
		await page.mouse.move(320, 200, { steps: 4 })
		await page.mouse.up()
		await expect.poll(async () => (await stars(page)).equals(before)).toBe(true)
	})
})
