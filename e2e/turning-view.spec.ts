import { expect, type Page, test } from "@playwright/test"
import { fixDate } from "./fix-date"
import { fixRandom } from "./fix-random"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

// On a slow CI runner, 10 seconds were once not enough to see the view stand still.
const STOP_TIMEOUT_MS = 20_000

// Software WebGL draws a small picture more than twice as fast as a full screen. On a slow CI
// runner, these tests came close to their time limit or went past it.
const SMALL_SCREEN = { width: 640, height: 400 }

const scene = (page: Page) => page.getByRole("img", { name: /island/i })
const pauseToggle = (page: Page) =>
	page.getByRole("button", { name: "Pause animation" })
const turnView = (page: Page, side: "left" | "right") =>
	page.getByRole("button", { name: `Turn view ${side}` })

// At night the sky is full of stars. They never move, so when they do on the screen, it is the
// view that turns.
async function openAtNight(page: Page) {
	await fixDate(page, "2026-06-21T23:30:00+02:00")
	await fixRandom(page)
	await page.goto("/")
	await expect(scene(page)).toBeVisible({ timeout: SCENE_TIMEOUT_MS })
}

const stars = (page: Page) =>
	page.screenshot({ clip: { x: 0, y: 0, width: 300, height: 40 } })

async function isTurning(page: Page) {
	const before = await stars(page)
	await page.waitForTimeout(1_000)
	return !before.equals(await stars(page))
}

// A slow CI runner still shows for a moment the pictures drawn earlier.
async function expectToStopTurning(page: Page) {
	await expect
		.poll(() => isTurning(page), { timeout: STOP_TIMEOUT_MS })
		.toBe(false)
}

async function pause(page: Page) {
	await pauseToggle(page).click()
	await expect(pauseToggle(page)).toHaveAttribute("aria-pressed", "true")
	await expectToStopTurning(page)
}

async function dragSideways(page: Page) {
	await page.mouse.move(200, 250)
	await page.mouse.down()
	await page.mouse.move(300, 250, { steps: 4 })
	await page.mouse.up()
}

test.describe("Turning around the island", () => {
	// Playwright's 30 seconds for a whole test would end it before STOP_TIMEOUT_MS does.
	test.describe.configure({ timeout: 60_000 })
	test.use({ timezoneId: "Europe/Paris", viewport: SMALL_SCREEN })

	test("turns slowly on its own, until a drag stops it for good (AC6.7, AC6.11)", async ({
		page,
	}) => {
		await openAtNight(page)
		expect(await isTurning(page)).toBe(true)

		await dragSideways(page)

		await expectToStopTurning(page)
	})

	test("stops turning on its own once a Rotation control is used (AC6.11)", async ({
		page,
	}) => {
		await openAtNight(page)
		expect(await isTurning(page)).toBe(true)

		await turnView(page, "right").click()

		await expectToStopTurning(page)
	})

	test("turns on its own again after a pause (AC6.12)", async ({ page }) => {
		await openAtNight(page)
		await pause(page)

		await pauseToggle(page).click()

		await expect.poll(() => isTurning(page), { timeout: 10_000 }).toBe(true)
	})

	test("turns with a drag while paused, and stays there when the Theme changes (AC6.1, AC6.6, AC6.13)", async ({
		page,
	}) => {
		await openAtNight(page)
		await pause(page)
		const before = await stars(page)

		await dragSideways(page)
		await expectToStopTurning(page)
		const after = await stars(page)
		expect(after.equals(before)).toBe(false)

		await page.getByRole("radio", { name: "Day" }).click()
		await page.getByRole("radio", { name: "Night" }).click()
		await expect.poll(async () => (await stars(page)).equals(after)).toBe(true)
	})

	test("keeps the starting view of a Day opening when the Theme toggle is used (AC6.13, plan 002 D8)", async ({
		page,
	}) => {
		// Noon in Paris: the Day starting view is turned away from the one of the calibration.
		await fixDate(page, "2026-06-21T12:00:00+02:00")
		await fixRandom(page)
		await page.goto("/")
		await expect(scene(page)).toBeVisible({ timeout: SCENE_TIMEOUT_MS })
		await pause(page)
		await page.getByRole("radio", { name: "Night" }).click()
		await expectToStopTurning(page)
		const night = await stars(page)

		await page.getByRole("radio", { name: "Day" }).click()
		await page.getByRole("radio", { name: "Night" }).click()

		await expect.poll(async () => (await stars(page)).equals(night)).toBe(true)
	})

	test("turns with the keyboard, there and back (AC6.4)", async ({ page }) => {
		await openAtNight(page)
		await pause(page)
		const before = await stars(page)

		// The Pause toggle has the focus: the Rotation controls come next.
		await page.keyboard.press("Tab")
		await expect(turnView(page, "left")).toBeFocused()
		await page.keyboard.press("Enter")
		await expectToStopTurning(page)
		expect((await stars(page)).equals(before)).toBe(false)

		await page.keyboard.press("Tab")
		await expect(turnView(page, "right")).toBeFocused()
		await page.keyboard.press("Space")
		await expect.poll(async () => (await stars(page)).equals(before)).toBe(true)
	})

	test("turns and tilts with the arrow keys while paused, there and back (spec 006, AC2.1, AC2.2, AC3.5)", async ({
		page,
	}) => {
		await openAtNight(page)
		await pause(page)
		const before = await stars(page)

		for (const { there, back } of [
			{ there: "ArrowLeft", back: "ArrowRight" },
			{ there: "ArrowUp", back: "ArrowDown" },
		]) {
			await page.keyboard.press(there)
			await expectToStopTurning(page)
			expect((await stars(page)).equals(before)).toBe(false)
			await page.keyboard.press(back)
			await expect
				.poll(async () => (await stars(page)).equals(before))
				.toBe(true)
		}
	})

	test("gives the arrow keys back to the view after a click on the scene (spec 006, AC2.3)", async ({
		page,
	}) => {
		await openAtNight(page)
		await pause(page)
		const night = page.getByRole("radio", { name: "Night" })
		await night.click()
		await expect(night).toBeFocused()
		const before = await stars(page)

		await page.mouse.click(SMALL_SCREEN.width / 2, SMALL_SCREEN.height / 2)
		await expect(night).not.toBeFocused()
		await page.keyboard.press("ArrowRight")

		await expectToStopTurning(page)
		await expect(night).toBeChecked()
		expect((await stars(page)).equals(before)).toBe(false)
	})

	test("has its Rotation controls near the bottom centre, large enough to tap", async ({
		page,
	}) => {
		await openAtNight(page)

		const left = await turnView(page, "left").boundingBox()
		const right = await turnView(page, "right").boundingBox()
		const viewport = page.viewportSize()
		if (left === null || right === null || viewport === null) {
			throw new Error("A Rotation control has no place on the page.")
		}
		const middle = (left.x + right.x + right.width) / 2
		expect(middle).toBeCloseTo(viewport.width / 2, 0)
		expect(left.y).toBeGreaterThan(viewport.height * 0.8)
		expect(Math.min(left.width, left.height)).toBeGreaterThanOrEqual(24)
	})
})

test.describe("Turning around the island with a finger", () => {
	test.use({
		timezoneId: "Europe/Paris",
		viewport: { width: 390, height: 844 },
		hasTouch: true,
		isMobile: true,
	})

	async function swipe(page: Page, across: number, down: number) {
		const client = await page.context().newCDPSession(page)
		const at = (share: number) => [
			{ x: 150 + across * share, y: 400 + down * share },
		]
		await client.send("Input.dispatchTouchEvent", {
			type: "touchStart",
			touchPoints: at(0),
		})
		for (const share of [0.25, 0.5, 0.75, 1]) {
			await client.send("Input.dispatchTouchEvent", {
				type: "touchMove",
				touchPoints: at(share),
			})
		}
		await client.send("Input.dispatchTouchEvent", {
			type: "touchEnd",
			touchPoints: [],
		})
	}

	test("follows a sideways swipe, and leaves the others to the page (AC6.1, AC6.8)", async ({
		page,
	}) => {
		await openAtNight(page)
		await pause(page)
		const before = await stars(page)

		await swipe(page, 0, 200)
		await expectToStopTurning(page)
		expect((await stars(page)).equals(before)).toBe(true)
		expect(
			await scene(page)
				.locator("canvas")
				.evaluate((canvas) => getComputedStyle(canvas).touchAction),
		).toBe("pan-y pinch-zoom")

		await swipe(page, 150, 0)
		await expectToStopTurning(page)
		expect((await stars(page)).equals(before)).toBe(false)
	})
})
